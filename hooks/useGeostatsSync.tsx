import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AppState, Platform, type AppStateStatus } from "react-native";

import {
  clearStoredGeostatsSyncConfig,
  getStoredGeostatsSyncConfig,
  saveStoredGeostatsSyncConfig,
} from "../storage/geostatsSyncStorage";
import {
  createGeostatsSyncConfig,
  syncGeostatsCountries,
  type GeostatsSyncConfig,
  type GeostatsSyncRunResult,
} from "../utils/geostatsSync";
import { useCountryStatuses } from "./useCountryStatuses";

const AUTO_SYNC_COOLDOWN_MS = 30_000;

interface GeostatsSyncContextValue {
  config: GeostatsSyncConfig | null;
  isLoaded: boolean;
  isSyncing: boolean;
  connect: (credentials: { feedUrl: string; token: string }) => Promise<GeostatsSyncRunResult | null>;
  syncNow: () => Promise<GeostatsSyncRunResult | null>;
  disconnect: () => Promise<void>;
}

const GeostatsSyncContext = createContext<GeostatsSyncContextValue | null>(null);

export function GeostatsSyncProvider({ children }: { children: ReactNode }) {
  const { loadState, homeCountry, mergeVisitedCountries } = useCountryStatuses();
  const [config, setConfig] = useState<GeostatsSyncConfig | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const configRef = useRef<GeostatsSyncConfig | null>(null);
  const loadStateRef = useRef(loadState);
  const homeCountryRef = useRef(homeCountry);
  const connectionVersionRef = useRef(0);
  const inFlightSyncRef = useRef<Promise<GeostatsSyncRunResult | null> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastAutoAttemptAtRef = useRef(0);
  const hasRunStartupSyncRef = useRef(false);

  loadStateRef.current = loadState;
  homeCountryRef.current = homeCountry;

  useEffect(() => {
    let active = true;
    void getStoredGeostatsSyncConfig().then((stored) => {
      if (!active) {
        return;
      }
      configRef.current = stored;
      setConfig(stored);
      setIsLoaded(true);
    });
    return () => {
      active = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const runSync = useCallback(
    ({
      manual,
      configOverride,
    }: {
      manual: boolean;
      configOverride?: GeostatsSyncConfig;
    }): Promise<GeostatsSyncRunResult | null> => {
      const targetConfig = configOverride ?? configRef.current;
      if (!targetConfig || loadStateRef.current !== "ready") {
        return Promise.resolve(null);
      }

      if (inFlightSyncRef.current) {
        return inFlightSyncRef.current;
      }

      const nowMs = Date.now();
      if (!manual && nowMs - lastAutoAttemptAtRef.current < AUTO_SYNC_COOLDOWN_MS) {
        return Promise.resolve(null);
      }
      if (!manual) {
        lastAutoAttemptAtRef.current = nowMs;
      }

      const runVersion = connectionVersionRef.current;
      const abortController = typeof AbortController !== "undefined" ? new AbortController() : null;
      abortControllerRef.current = abortController;
      setIsSyncing(true);

      const promise = syncGeostatsCountries({
        config: targetConfig,
        homeCountry: homeCountryRef.current,
        signal: abortController?.signal,
        mergeVisitedCountries: async (codes, dates) => {
          if (connectionVersionRef.current !== runVersion) {
            return [];
          }
          return mergeVisitedCountries(codes, dates);
        },
        saveConfig: async (nextConfig) => {
          if (connectionVersionRef.current !== runVersion) {
            return;
          }
          await saveStoredGeostatsSyncConfig(nextConfig);
          if (connectionVersionRef.current === runVersion) {
            configRef.current = nextConfig;
            setConfig(nextConfig);
          }
        },
      })
        .then((result) => {
          if (connectionVersionRef.current !== runVersion) {
            return null;
          }
          configRef.current = result.config;
          setConfig(result.config);
          return result;
        })
        .finally(() => {
          if (abortControllerRef.current === abortController) {
            abortControllerRef.current = null;
          }
          if (inFlightSyncRef.current === promise) {
            inFlightSyncRef.current = null;
          }
          if (connectionVersionRef.current === runVersion) {
            setIsSyncing(false);
          }
        });

      inFlightSyncRef.current = promise;
      return promise;
    },
    [mergeVisitedCountries],
  );

  // Automatic sync on app startup once both config and country statuses are ready.
  useEffect(() => {
    if (!isLoaded || loadState !== "ready" || !config || hasRunStartupSyncRef.current) {
      return;
    }
    hasRunStartupSyncRef.current = true;
    void runSync({ manual: false });
  }, [config, isLoaded, loadState, runSync]);

  // Automatic sync when returning to the foreground (native AppState & web visibilitychange).
  useEffect(() => {
    if (!isLoaded || !config) {
      return;
    }

    let previousState: AppStateStatus = AppState.currentState;
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (previousState !== "active" && nextState === "active") {
        void runSync({ manual: false });
      }
      previousState = nextState;
    });

    let removeWebListener: (() => void) | undefined;
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const handleVisibilityChange = () => {
        if (document.visibilityState === "visible") {
          void runSync({ manual: false });
        }
      };
      document.addEventListener("visibilitychange", handleVisibilityChange);
      removeWebListener = () => {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      };
    }

    return () => {
      subscription.remove();
      removeWebListener?.();
    };
  }, [config, isLoaded, runSync]);

  const connect = useCallback(
    async ({ feedUrl, token }: { feedUrl: string; token: string }) => {
      const nextConfig = createGeostatsSyncConfig(feedUrl, token);
      connectionVersionRef.current += 1;
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      inFlightSyncRef.current = null;
      setIsSyncing(false);

      await saveStoredGeostatsSyncConfig(nextConfig);
      configRef.current = nextConfig;
      setConfig(nextConfig);

      if (loadStateRef.current === "ready") {
        hasRunStartupSyncRef.current = true;
        return runSync({ manual: true, configOverride: nextConfig });
      }
      hasRunStartupSyncRef.current = false;
      return null;
    },
    [runSync],
  );

  const syncNow = useCallback(() => runSync({ manual: true }), [runSync]);

  const disconnect = useCallback(async () => {
    connectionVersionRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    inFlightSyncRef.current = null;
    setIsSyncing(false);

    await clearStoredGeostatsSyncConfig();
    configRef.current = null;
    setConfig(null);
  }, []);

  const value = useMemo(
    () => ({
      config,
      isLoaded,
      isSyncing,
      connect,
      syncNow,
      disconnect,
    }),
    [config, isLoaded, isSyncing, connect, syncNow, disconnect],
  );

  return <GeostatsSyncContext.Provider value={value}>{children}</GeostatsSyncContext.Provider>;
}

export function useGeostatsSync() {
  const context = useContext(GeostatsSyncContext);
  if (!context) {
    throw new Error("useGeostatsSync must be used inside GeostatsSyncProvider");
  }
  return context;
}
