import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  CorruptCountryStatusesError,
  getStoredCountryStatuses,
  subscribeToStoredCountryStatuses,
  updateStoredCountryStatuses,
} from "../storage/countryStatusStorage";
import type { CountryStatus, CountryStatusMap } from "../theme/types";
import { applyCountryStatus, revertCountryStatus, type CountryStatusChange } from "../utils/countryStatusChange";
import { mergeGeostatsVisitedCountries } from "../utils/geostatsSync";

type LoadState = "loading" | "ready" | "error" | "corrupt";
export type SavedCountryStatusChange = CountryStatusChange & { id: number };

interface CountryStatusesContextValue {
  statuses: CountryStatusMap;
  loadState: LoadState;
  retryLoad: () => void;
  discardCorruptHistory: () => void;
  readHistory: () => Promise<CountryStatusMap>;
  restoreHistory: (backup: CountryStatusMap) => Promise<void>;
  mergeVisitedCountries: (codes: readonly string[]) => Promise<string[]>;
  setCountryStatus: (code: string, status: CountryStatus) => Promise<void>;
  recentChange: SavedCountryStatusChange | null;
  undoCountryStatus: (change: SavedCountryStatusChange) => Promise<boolean>;
  dismissCountryStatusNotice: (id: number) => void;
}

const CountryStatusesContext = createContext<CountryStatusesContextValue | null>(null);

export function CountryStatusesProvider({ children }: { children: ReactNode }) {
  const [statuses, setStatuses] = useState<CountryStatusMap>({});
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
          setStatuses(await getStoredCountryStatuses({ discardCorrupt }));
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

  const readHistory = useCallback(() => queueStorage(getStoredCountryStatuses), [queueStorage]);

  const restoreHistory = useCallback(
    (backup: CountryStatusMap) =>
      queueStorage(async () => {
        const next = await updateStoredCountryStatuses(
          (current) => ({ ...current, ...backup }),
          { recoverCorrupt: loadState === "corrupt", refreshCodes: Object.keys(backup) },
        );
        setStatuses(next.statuses);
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
        const next = await updateStoredCountryStatuses((current) => {
          previous = current[code] ?? "unmarked";
          return applyCountryStatus(current, code, status);
        });
        setStatuses(next.statuses);
        const revision = next.revisions[code];
        if (previous !== status && revision) {
          setRecentChange({ code, previous, status, revision, id: ++changeId.current });
        }
      }),
    [queueStorage],
  );

  const undoCountryStatus = useCallback(
    (change: SavedCountryStatusChange) =>
      queueStorage(async () => {
        let reverted = false;
        const next = await updateStoredCountryStatuses((current, revisions) => {
          const updated = revertCountryStatus(current, change, revisions[change.code]);
          reverted = updated !== current;
          return updated;
        });
        setStatuses(next.statuses);
        return reverted;
      }),
    [queueStorage],
  );

  const dismissCountryStatusNotice = useCallback((id: number) => {
    setRecentChange((current) => current?.id === id ? null : current);
  }, []);

  const value = useMemo(
    () => ({
      statuses, loadState, retryLoad, discardCorruptHistory, readHistory, restoreHistory, mergeVisitedCountries,
      setCountryStatus, recentChange, undoCountryStatus, dismissCountryStatusNotice,
    }),
    [
      statuses, loadState, retryLoad, discardCorruptHistory, readHistory, restoreHistory, mergeVisitedCountries,
      setCountryStatus, recentChange, undoCountryStatus, dismissCountryStatusNotice,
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
