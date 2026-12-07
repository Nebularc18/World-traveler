import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  CorruptCountryStatusesError,
  getStoredTravelHistory,
  subscribeToStoredCountryStatuses,
  updateStoredCountryStatuses,
  type TravelHistory,
} from "../storage/countryStatusStorage";
import type { CountryStatus, CountryStatusMap, RegionStatus, RegionStatusMap } from "../theme/types";
import { applyCountryStatus, revertCountryStatus, type CountryStatusChange } from "../utils/countryStatusChange";
import { mergeGeostatsVisitedCountries } from "../utils/geostatsSync";
import {
  applyRegionStatusWithCountry,
  clearCountryRegionStatuses,
  extractCountryRegionStatuses,
  restoreCountryRegionStatuses,
  setAllCountryRegionStatuses,
} from "../utils/regionStatusChange";

type LoadState = "loading" | "ready" | "error" | "corrupt";
export type SavedCountryStatusChange = CountryStatusChange & { id: number };

interface CountryStatusesContextValue {
  statuses: CountryStatusMap;
  regionStatuses: RegionStatusMap;
  loadState: LoadState;
  retryLoad: () => void;
  discardCorruptHistory: () => void;
  readHistory: () => Promise<TravelHistory>;
  restoreHistory: (backup: TravelHistory) => Promise<void>;
  mergeVisitedCountries: (codes: readonly string[]) => Promise<string[]>;
  setCountryStatus: (code: string, status: CountryStatus) => Promise<void>;
  setRegionStatus: (regionCode: string, status: RegionStatus) => Promise<void>;
  toggleRegionVisited: (regionCode: string) => Promise<void>;
  setAllCountryRegionsStatus: (countryCode: string, status: RegionStatus) => Promise<void>;
  recentChange: SavedCountryStatusChange | null;
  undoCountryStatus: (change: SavedCountryStatusChange) => Promise<boolean>;
  dismissCountryStatusNotice: (id: number) => void;
}

const CountryStatusesContext = createContext<CountryStatusesContextValue | null>(null);

export function CountryStatusesProvider({ children }: { children: ReactNode }) {
  const [statuses, setStatuses] = useState<CountryStatusMap>({});
  const [regionStatuses, setRegionStatuses] = useState<RegionStatusMap>({});
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [recentChange, setRecentChange] = useState<SavedCountryStatusChange | null>(null);
  const changeId = useRef(0);
  const storageQueue = useRef<Promise<unknown>>(Promise.resolve());

  const queueStorage = useCallback(function queueStorage<T>(operation: () => Promise<T>) {
    const result = storageQueue.current.then(operation);
    storageQueue.current = result.catch(() => undefined);
    return result;
  }, []);

  const loadStatuses = useCallback(
    ({ background = false, discardCorrupt = false } = {}) =>
      queueStorage(async () => {
        try {
          const history = await getStoredTravelHistory({ discardCorrupt });
          setStatuses(history.statuses);
          setRegionStatuses(history.regionStatuses);
          setLoadState("ready");
        } catch (error) {
          if (error instanceof CorruptCountryStatusesError) {
            setLoadState("corrupt");
            setRecentChange(null);
          } else if (!background) {
            setLoadState("error");
          }
        }
      }),
    [queueStorage],
  );

  useEffect(() => {
    void loadStatuses();
    return subscribeToStoredCountryStatuses(() => {
      void loadStatuses({ background: true });
    });
  }, [loadStatuses]);

  const retryLoad = useCallback(() => {
    if (loadState === "error" || loadState === "corrupt") {
      setLoadState("loading");
      void loadStatuses();
    }
  }, [loadState, loadStatuses]);

  const discardCorruptHistory = useCallback(() => {
    if (loadState === "corrupt") {
      setLoadState("loading");
      void loadStatuses({ discardCorrupt: true });
    }
  }, [loadState, loadStatuses]);

  const readHistory = useCallback(() => queueStorage(() => getStoredTravelHistory()), [queueStorage]);

  const restoreHistory = useCallback(
    (backup: TravelHistory) =>
      queueStorage(async () => {
        const next = await updateStoredCountryStatuses(
          (current, _revisions, currentRegions) => ({
            statuses: { ...current, ...backup.statuses },
            regionStatuses: { ...currentRegions, ...backup.regionStatuses },
          }),
          { recoverCorrupt: loadState === "corrupt", refreshCodes: Object.keys(backup.statuses) },
        );
        setStatuses(next.statuses);
        setRegionStatuses(next.regionStatuses);
        setRecentChange(null);
        setLoadState("ready");
      }),
    [loadState, queueStorage],
  );

  const mergeVisitedCountries = useCallback(
    (codes: readonly string[]) =>
      queueStorage(async () => {
        let addedCodes: string[] = [];
        const next = await updateStoredCountryStatuses((current) => {
          const result = mergeGeostatsVisitedCountries(current, codes);
          addedCodes = result.addedCodes;
          return result.nextStatuses;
        });
        if (addedCodes.length > 0) {
          setStatuses(next.statuses);
        }
        return addedCodes;
      }),
    [queueStorage],
  );

  const setCountryStatus = useCallback(
    (code: string, status: CountryStatus) =>
      queueStorage(async () => {
        let previous: CountryStatus = status;
        let previousRegions: RegionStatusMap | undefined;
        const next = await updateStoredCountryStatuses((current, _revisions, currentRegions) => {
          previous = current[code] ?? "unmarked";
          const nextStatuses = applyCountryStatus(current, code, status);
          if (status === "unmarked") {
            const existingCountryRegions = extractCountryRegionStatuses(currentRegions, code);
            if (Object.keys(existingCountryRegions).length > 0) {
              previousRegions = existingCountryRegions;
            }
            return {
              statuses: nextStatuses,
              regionStatuses: clearCountryRegionStatuses(currentRegions, code),
            };
          }
          return nextStatuses;
        });
        setStatuses(next.statuses);
        setRegionStatuses(next.regionStatuses);
        const revision = next.revisions[code];
        if (previous !== status && revision) {
          setRecentChange({
            code,
            previous,
            status,
            revision,
            previousRegions,
            id: ++changeId.current,
          });
        }
      }),
    [queueStorage],
  );

  const setRegionStatus = useCallback(
    (regionCode: string, status: RegionStatus) =>
      queueStorage(async () => {
        const next = await updateStoredCountryStatuses((current, _revisions, currentRegions) =>
          applyRegionStatusWithCountry(current, currentRegions, regionCode, status),
        );
        setStatuses(next.statuses);
        setRegionStatuses(next.regionStatuses);
      }),
    [queueStorage],
  );

  const toggleRegionVisited = useCallback(
    (regionCode: string) =>
      queueStorage(async () => {
        const next = await updateStoredCountryStatuses((current, _revisions, currentRegions) => {
          const nextStatus: RegionStatus = currentRegions[regionCode] === "visited" ? "unmarked" : "visited";
          return applyRegionStatusWithCountry(current, currentRegions, regionCode, nextStatus);
        });
        setStatuses(next.statuses);
        setRegionStatuses(next.regionStatuses);
      }),
    [queueStorage],
  );

  const setAllCountryRegionsStatus = useCallback(
    (countryCode: string, status: RegionStatus) =>
      queueStorage(async () => {
        const next = await updateStoredCountryStatuses((current, _revisions, currentRegions) => {
          const nextRegions = setAllCountryRegionStatuses(currentRegions, countryCode, status);
          const nextStatuses =
            status === "visited" && current[countryCode] !== "visited"
              ? applyCountryStatus(current, countryCode, "visited")
              : current;
          return { statuses: nextStatuses, regionStatuses: nextRegions };
        });
        setStatuses(next.statuses);
        setRegionStatuses(next.regionStatuses);
      }),
    [queueStorage],
  );

  const undoCountryStatus = useCallback(
    (change: SavedCountryStatusChange) =>
      queueStorage(async () => {
        let reverted = false;
        const next = await updateStoredCountryStatuses((current, revisions, currentRegions) => {
          const updated = revertCountryStatus(current, change, revisions[change.code]);
          reverted = updated !== current;
          if (reverted && change.previousRegions) {
            return {
              statuses: updated,
              regionStatuses: restoreCountryRegionStatuses(currentRegions, change.code, change.previousRegions),
            };
          }
          return updated;
        });
        setStatuses(next.statuses);
        setRegionStatuses(next.regionStatuses);
        return reverted;
      }),
    [queueStorage],
  );

  const dismissCountryStatusNotice = useCallback((id: number) => {
    setRecentChange((current) => (current?.id === id ? null : current));
  }, []);

  const value = useMemo(
    () => ({
      statuses,
      regionStatuses,
      loadState,
      retryLoad,
      discardCorruptHistory,
      readHistory,
      restoreHistory,
      mergeVisitedCountries,
      setCountryStatus,
      setRegionStatus,
      toggleRegionVisited,
      setAllCountryRegionsStatus,
      recentChange,
      undoCountryStatus,
      dismissCountryStatusNotice,
    }),
    [
      statuses,
      regionStatuses,
      loadState,
      retryLoad,
      discardCorruptHistory,
      readHistory,
      restoreHistory,
      mergeVisitedCountries,
      setCountryStatus,
      setRegionStatus,
      toggleRegionVisited,
      setAllCountryRegionsStatus,
      recentChange,
      undoCountryStatus,
      dismissCountryStatusNotice,
    ],
  );

  return <CountryStatusesContext.Provider value={value}>{children}</CountryStatusesContext.Provider>;
}

export function useCountryStatuses() {
  const context = useContext(CountryStatusesContext);

  if (!context) {
    throw new Error("useCountryStatuses must be used inside CountryStatusesProvider");
  }

  return context;
}
