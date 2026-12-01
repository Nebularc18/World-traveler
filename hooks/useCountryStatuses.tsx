import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { getStoredCountryStatuses, setStoredCountryStatuses } from "../storage/countryStatusStorage";
import type { CountryStatus, CountryStatusMap } from "../theme/types";

type LoadState = "loading" | "ready" | "error";

interface CountryStatusesContextValue {
  statuses: CountryStatusMap;
  loadState: LoadState;
  retryLoad: () => void;
  setCountryStatus: (code: string, status: CountryStatus) => Promise<void>;
}

const CountryStatusesContext = createContext<CountryStatusesContextValue | null>(null);

export function CountryStatusesProvider({ children }: { children: ReactNode }) {
  const [statuses, setStatuses] = useState<CountryStatusMap>({});
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const loadedStatusesRef = useRef<CountryStatusMap | null>(null);
  const persistenceQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let isMounted = true;

    getStoredCountryStatuses().then(
      (storedStatuses) => {
        if (isMounted) {
          loadedStatusesRef.current = storedStatuses;
          setStatuses(storedStatuses);
          setLoadState("ready");
        }
      },
      () => {
        if (isMounted) {
          setLoadState("error");
        }
      },
    );

    return () => {
      isMounted = false;
    };
  }, [loadAttempt]);

  const retryLoad = useCallback(() => {
    if (loadState === "error") {
      setLoadState("loading");
      setLoadAttempt((attempt) => attempt + 1);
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
    () => ({ statuses, loadState, retryLoad, setCountryStatus }),
    [statuses, loadState, retryLoad, setCountryStatus],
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
