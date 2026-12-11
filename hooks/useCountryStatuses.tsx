import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  MAX_COUNTRY_NOTE_LENGTH,
  type CountryNotes,
} from "../storage/countryStatusData";
import {
  CorruptCountryStatusesError,
  getStoredTravelHistory,
  subscribeToStoredCountryStatuses,
  updateStoredCountryStatuses,
  type TravelHistory,
} from "../storage/countryStatusStorage";
import type { CountryStatus, CountryStatusMap, RegionStatus, RegionStatusMap } from "../theme/types";
import { applyCountryStatus, revertCountryStatus, type CountryStatusChange } from "../utils/countryStatusChange";
import { isVisitDate, mergeVisitDates, type VisitDates } from "../utils/visitDates";
import { mergeGeostatsHistory, type GeostatsMergeSummary } from "../utils/geostatsSync";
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
  mergeVisitedCountries: (codes: readonly string[], dates?: VisitDates) => Promise<GeostatsMergeSummary>;
  visitDates: VisitDates;
  notes: CountryNotes;
  homeCountry: string | null;
  territoryParents: Record<string, string>;
  setHomeCountry: (code: string | null) => Promise<void>;
  setTerritoryParent: (code: string, parent: string) => Promise<void>;
  changeVisitDate: (code: string, date: string, remove?: boolean) => Promise<void>;
  setCountryNote: (code: string, note: string) => Promise<void>;
  setCountryStatus: (code: string, status: CountryStatus) => Promise<void>;
  setRegionStatus: (regionCode: string, status: RegionStatus) => Promise<void>;
  toggleRegionVisited: (regionCode: string) => Promise<void>;
  setAllCountryRegionsStatus: (countryCode: string, status: RegionStatus) => Promise<void>;
  recentChange: SavedCountryStatusChange | null;
  undoCountryStatus: (change: SavedCountryStatusChange) => Promise<boolean>;
  dismissCountryStatusNotice: (id: number) => void;
}

const CountryStatusesContext = createContext<CountryStatusesContextValue | null>(null);
const EMPTY_VISIT_DATES: VisitDates = {};
const EMPTY_NOTES: CountryNotes = {};
const EMPTY_TERRITORY_PARENTS: Record<string, string> = {};

export function CountryStatusesProvider({ children }: { children: ReactNode }) {
  const [statuses, setStatuses] = useState<CountryStatusMap>({});
  const [regionStatuses, setRegionStatuses] = useState<RegionStatusMap>({});
  const [travelDetails, setTravelDetails] = useState<Pick<TravelHistory, "visitDates" | "notes" | "homeCountry" | "territoryParents">>({});
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [recentChange, setRecentChange] = useState<SavedCountryStatusChange | null>(null);
  const changeId = useRef(0);
  const storageQueue = useRef<Promise<unknown>>(Promise.resolve());
  const pendingWrites = useRef(0);
  const statusesRef = useRef<CountryStatusMap>(statuses);
  const regionStatusesRef = useRef<RegionStatusMap>(regionStatuses);
  statusesRef.current = statuses;
  regionStatusesRef.current = regionStatuses;

  const queueStorage = useCallback(function queueStorage<T>(operation: () => Promise<T>) {
    const result = storageQueue.current.then(operation);
    storageQueue.current = result.catch(() => undefined);
    return result;
  }, []);

  const commitStoredStatuses = useCallback(
    (nextStatuses: CountryStatusMap, nextRegions?: RegionStatusMap) => {
      if (pendingWrites.current > 0) {
        return;
      }
      statusesRef.current = nextStatuses;
      setStatuses(nextStatuses);
      if (nextRegions !== undefined) {
        regionStatusesRef.current = nextRegions;
        setRegionStatuses(nextRegions);
      }
    },
    [],
  );

  const loadStatuses = useCallback(
    ({ background = false, discardCorrupt = false } = {}) =>
      queueStorage(async () => {
        try {
          const history = await getStoredTravelHistory({ discardCorrupt });
          commitStoredStatuses(history.statuses, history.regionStatuses);
          setTravelDetails(history);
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
    [commitStoredStatuses, queueStorage],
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
          (current, _revisions, currentRegions, snapshot) => ({
            statuses: { ...current, ...backup.statuses },
            regionStatuses: { ...currentRegions, ...backup.regionStatuses },
            visitDates: mergeVisitDates(snapshot.visitDates ?? {}, backup.visitDates ?? {}),
            ignoredVisitDates: mergeVisitDates(snapshot.ignoredVisitDates ?? {}, backup.ignoredVisitDates ?? {}),
            notes: backup.notes ? { ...snapshot.notes, ...backup.notes } : snapshot.notes,
            homeCountry: backup.homeCountry,
            territoryParents: backup.territoryParents
              ? { ...snapshot.territoryParents, ...backup.territoryParents }
              : undefined,
          }),
          { recoverCorrupt: loadState === "corrupt", refreshCodes: Object.keys(backup.statuses) },
        );
        commitStoredStatuses(next.statuses, next.regionStatuses);
        setTravelDetails(next);
        setRecentChange(null);
        setLoadState("ready");
      }),
    [commitStoredStatuses, loadState, queueStorage],
  );

  const mergeVisitedCountries = useCallback(
    (codes: readonly string[], dates: VisitDates = {}) =>
      queueStorage(async () => {
        let addedCodes: string[] = [];
        let addedVisitDates = 0;
        const next = await updateStoredCountryStatuses((current, _revisions, currentRegions, snapshot) => {
          const result = mergeGeostatsHistory(snapshot, codes, dates);
          addedCodes = result.addedCodes;
          addedVisitDates = result.addedVisitDates;
          return {
            statuses: result.nextStatuses,
            regionStatuses: currentRegions,
            visitDates: result.visitDates,
          };
        });
        commitStoredStatuses(next.statuses);
        setTravelDetails(next);
        return { addedCodes, addedVisitDates };
      }),
    [commitStoredStatuses, queueStorage],
  );

  const setHomeCountry = useCallback((code: string | null) =>
    queueStorage(async () => {
      const next = await updateStoredCountryStatuses((_current, _revisions, _regions, snapshot) => ({
        ...snapshot,
        homeCountry: code,
      }));
      setTravelDetails(next);
    }), [queueStorage]);

  const setTerritoryParent = useCallback((code: string, parent: string) =>
    queueStorage(async () => {
      const next = await updateStoredCountryStatuses((_current, _revisions, _regions, snapshot) => ({
        ...snapshot,
        territoryParents: { ...snapshot.territoryParents, [code]: parent },
      }));
      setTravelDetails(next);
    }), [queueStorage]);

  const changeVisitDate = useCallback((code: string, date: string, remove = false) =>
    queueStorage(async () => {
      if (!isVisitDate(date)) {
        throw new Error("Enter a year or a valid date.");
      }
      const next = await updateStoredCountryStatuses((current, _revisions, _regions, snapshot) => {
        const dates = snapshot.visitDates?.[code] ?? [];
        const visitDates = { ...snapshot.visitDates };
        const ignoredVisitDates = { ...snapshot.ignoredVisitDates };
        const ignored = ignoredVisitDates[code] ?? [];
        if (remove) {
          ignoredVisitDates[code] = [...new Set([...ignored, date])].sort();
        } else if (ignored.length > 0) {
          const remaining = ignored.filter((saved) => saved !== date);
          if (remaining.length > 0) {
            ignoredVisitDates[code] = remaining;
          } else {
            delete ignoredVisitDates[code];
          }
        }
        const updated = remove ? dates.filter((saved) => saved !== date) : [...new Set([...dates, date])].sort();
        if (updated.length > 0) {
          visitDates[code] = updated;
        } else {
          delete visitDates[code];
        }
        return {
          ...snapshot,
          statuses:
            !remove && current[code] !== "visited" && current[code] !== "lived"
              ? { ...current, [code]: "visited" }
              : current,
          visitDates,
          ignoredVisitDates,
        };
      });
      commitStoredStatuses(next.statuses);
      setTravelDetails(next);
    }), [commitStoredStatuses, queueStorage]);

  const setCountryNote = useCallback((code: string, rawNote: string) =>
    queueStorage(async () => {
      const trimmed = rawNote.trim().slice(0, MAX_COUNTRY_NOTE_LENGTH);
      const next = await updateStoredCountryStatuses((_current, _revisions, _regions, snapshot) => {
        const nextNotes = { ...snapshot.notes };
        if (trimmed.length > 0) {
          nextNotes[code] = trimmed;
        } else {
          delete nextNotes[code];
        }
        return {
          ...snapshot,
          notes: nextNotes,
        };
      });
      setTravelDetails(next);
    }), [queueStorage]);

  const setCountryStatus = useCallback(
    (code: string, status: CountryStatus) => {
      const optimisticStatuses = applyCountryStatus(statusesRef.current, code, status);
      const prevRegions = regionStatusesRef.current;
      const optimisticRegions =
        status === "unmarked" ? clearCountryRegionStatuses(prevRegions, code) : prevRegions;
      statusesRef.current = optimisticStatuses;
      regionStatusesRef.current = optimisticRegions;
      setStatuses(optimisticStatuses);
      if (optimisticRegions !== prevRegions) {
        setRegionStatuses(optimisticRegions);
      }
      pendingWrites.current += 1;

      return queueStorage(async () => {
        let previous: CountryStatus = status;
        let previousRegions: RegionStatusMap | undefined;
        try {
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
          pendingWrites.current = Math.max(0, pendingWrites.current - 1);
          if (pendingWrites.current === 0) {
            statusesRef.current = next.statuses;
            regionStatusesRef.current = next.regionStatuses;
            setStatuses(next.statuses);
            setRegionStatuses(next.regionStatuses);
          }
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
        } catch (error) {
          pendingWrites.current = Math.max(0, pendingWrites.current - 1);
          if (pendingWrites.current === 0) {
            void loadStatuses({ background: true });
          }
          throw error;
        }
      });
    },
    [loadStatuses, queueStorage],
  );

  const setRegionStatus = useCallback(
    (regionCode: string, status: RegionStatus) => {
      const optimistic = applyRegionStatusWithCountry(
        statusesRef.current,
        regionStatusesRef.current,
        regionCode,
        status,
      );
      statusesRef.current = optimistic.statuses;
      regionStatusesRef.current = optimistic.regionStatuses;
      setStatuses(optimistic.statuses);
      setRegionStatuses(optimistic.regionStatuses);
      pendingWrites.current += 1;

      return queueStorage(async () => {
        try {
          const next = await updateStoredCountryStatuses((current, _revisions, currentRegions) =>
            applyRegionStatusWithCountry(current, currentRegions, regionCode, status),
          );
          pendingWrites.current = Math.max(0, pendingWrites.current - 1);
          if (pendingWrites.current === 0) {
            statusesRef.current = next.statuses;
            regionStatusesRef.current = next.regionStatuses;
            setStatuses(next.statuses);
            setRegionStatuses(next.regionStatuses);
          }
        } catch (error) {
          pendingWrites.current = Math.max(0, pendingWrites.current - 1);
          if (pendingWrites.current === 0) {
            void loadStatuses({ background: true });
          }
          throw error;
        }
      });
    },
    [loadStatuses, queueStorage],
  );

  const toggleRegionVisited = useCallback(
    (regionCode: string) => {
      const nextStatus: RegionStatus = regionStatusesRef.current[regionCode] === "visited" ? "unmarked" : "visited";
      return setRegionStatus(regionCode, nextStatus);
    },
    [setRegionStatus],
  );

  const setAllCountryRegionsStatus = useCallback(
    (countryCode: string, status: RegionStatus) => {
      const optimisticRegions = setAllCountryRegionStatuses(regionStatusesRef.current, countryCode, status);
      const optimisticStatuses =
        status === "visited" &&
        statusesRef.current[countryCode] !== "visited" &&
        statusesRef.current[countryCode] !== "lived"
          ? applyCountryStatus(statusesRef.current, countryCode, "visited")
          : statusesRef.current;
      statusesRef.current = optimisticStatuses;
      regionStatusesRef.current = optimisticRegions;
      setStatuses(optimisticStatuses);
      setRegionStatuses(optimisticRegions);
      pendingWrites.current += 1;

      return queueStorage(async () => {
        try {
          const next = await updateStoredCountryStatuses((current, _revisions, currentRegions) => {
            const nextRegions = setAllCountryRegionStatuses(currentRegions, countryCode, status);
            const nextStatuses =
              status === "visited" && current[countryCode] !== "visited" && current[countryCode] !== "lived"
                ? applyCountryStatus(current, countryCode, "visited")
                : current;
            return { statuses: nextStatuses, regionStatuses: nextRegions };
          });
          pendingWrites.current = Math.max(0, pendingWrites.current - 1);
          if (pendingWrites.current === 0) {
            statusesRef.current = next.statuses;
            regionStatusesRef.current = next.regionStatuses;
            setStatuses(next.statuses);
            setRegionStatuses(next.regionStatuses);
          }
        } catch (error) {
          pendingWrites.current = Math.max(0, pendingWrites.current - 1);
          if (pendingWrites.current === 0) {
            void loadStatuses({ background: true });
          }
          throw error;
        }
      });
    },
    [loadStatuses, queueStorage],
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
        commitStoredStatuses(next.statuses, next.regionStatuses);
        return reverted;
      }),
    [commitStoredStatuses, queueStorage],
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
      visitDates: travelDetails.visitDates ?? EMPTY_VISIT_DATES,
      notes: travelDetails.notes ?? EMPTY_NOTES,
      homeCountry: travelDetails.homeCountry ?? null,
      territoryParents: travelDetails.territoryParents ?? EMPTY_TERRITORY_PARENTS,
      setHomeCountry,
      setTerritoryParent,
      changeVisitDate,
      setCountryNote,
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
      travelDetails,
      setHomeCountry,
      setTerritoryParent,
      changeVisitDate,
      setCountryNote,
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
