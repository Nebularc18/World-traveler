import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import {
  CorruptCountryStatusesError,
  getStoredCountryStatuses,
  setStoredCountryStatuses,
} from "../storage/countryStatusStorage";
import type { CountryStatus, CountryStatusMap } from "../theme/types";

type LoadState = "loading" | "ready" | "error" | "corrupt";

interface CountryStatusesContextValue {
  statuses: CountryStatusMap;
  loadState: LoadState;
  retryLoad: () => void;
  discardCorruptHistory: () => void;
  setCountryStatus: (code: string, status: CountryStatus) => Promise<void>;
}

const CountryStatusesContext = createContext<CountryStatusesContextValue | null>(null);

export function CountryStatusesProvider({ children }: { children: ReactNode }) {
  const [statuses, setStatuses] = useState<CountryStatusMap>({});
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadRequest, setLoadRequest] = useState({ discardCorrupt: false });
  const loadedStatusesRef = useRef<CountryStatusMap | null>(null);
  const persistenceQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let isMounted = true;

    getStoredCountryStatuses(loadRequest).then(
      (storedStatuses) => {
        if (isMounted) {
          loadedStatusesRef.current = storedStatuses;
          setStatuses(storedStatuses);
          setLoadState("ready");
        }
      },
      (error: unknown) => {
        if (isMounted) {
          setLoadState(error instanceof CorruptCountryStatusesError ? "corrupt" : "error");
        }
      },
    );

    return () => {
      isMounted = false;
    };
  }, [loadRequest]);

  const retryLoad = useCallback(() => {
    if (loadState === "error" || loadState === "corrupt") {
      setLoadState("loading");
      setLoadRequest({ discardCorrupt: false });
    }
  }, [loadState]);

  const discardCorruptHistory = useCallback(() => {
    if (loadState === "corrupt") {
      setLoadState("loading");
      setLoadRequest({ discardCorrupt: true });
    }
  }, [loadState]);

  const setCountryStatus = useCallback(async (code: string, status: CountryStatus) => {
    const persistPromise = persistenceQueueRef.current.then(async () => {
      const currentStatuses = loadedStatusesRef.current;
      if (currentStatuses === null) {
        throw new Error("Country statuses have not loaded.");
      }

      if ((currentStatuses[code] ?? "unmarked") === status) {
        return;
      }

      const nextStatuses = { ...currentStatuses };
      if (status === "unmarked") {
        delete nextStatuses[code];
      } else {
        nextStatuses[code] = status;
      }

      await setStoredCountryStatuses(nextStatuses);
      loadedStatusesRef.current = nextStatuses;
      setStatuses(nextStatuses);
    });

    persistenceQueueRef.current = persistPromise.catch(() => undefined);
    await persistPromise;
  }, []);

  const value = useMemo(
    () => ({ statuses, loadState, retryLoad, discardCorruptHistory, setCountryStatus }),
    [statuses, loadState, retryLoad, discardCorruptHistory, setCountryStatus],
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
