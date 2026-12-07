import type { CountryStatusMap } from "../theme/types";
import {
  COUNTRY_STATUSES_KEY,
  CorruptCountryStatusesError,
  EMPTY_COUNTRY_STATUS_SNAPSHOT,
  parseStoredCountryStatuses,
  serializeCountryStatusSnapshot,
  updateCountryStatusSnapshot,
  type CountryStatusSnapshot,
  type CountryStatusUpdateOptions,
  type TravelHistory,
  type UpdateCountryStatuses,
} from "./countryStatusData";

export { CorruptCountryStatusesError, type TravelHistory } from "./countryStatusData";

const DATABASE_NAME = "world-traveler";
const STORE_NAME = "country-statuses";
const RECORD_KEY = "current";
const tabId = Math.random();

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function accessStatuses(
  update?: UpdateCountryStatuses,
  { recoverCorrupt = false, refreshCodes }: CountryStatusUpdateOptions = {},
) {
  const database = await openDatabase();
  try {
    const result = await new Promise<{
      snapshot: CountryStatusSnapshot;
      changed: boolean;
      legacyValue: string | null;
    }>(
      (resolve, reject) => {
        // IndexedDB serializes read-write transactions across tabs.
        const transaction = database.transaction(STORE_NAME, "readwrite");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(RECORD_KEY);
        let snapshot: CountryStatusSnapshot;
        let changed = false;
        let legacyValue: string | null = null;
        transaction.oncomplete = () => resolve({ snapshot, changed, legacyValue });
        transaction.onabort = () => reject(transaction.error ?? new Error("Save was interrupted."));

        request.onsuccess = () => {
          try {
            const needsMigration = request.result === undefined;
            if (needsMigration) {
              legacyValue = window.localStorage.getItem(COUNTRY_STATUSES_KEY);
            }
            const stored = parseStoredCountryStatuses(needsMigration ? legacyValue : request.result);
            if (stored === null && !recoverCorrupt) {
              throw new CorruptCountryStatusesError();
            }

            const current = stored ?? EMPTY_COUNTRY_STATUS_SNAPSHOT;
            snapshot = update ? updateCountryStatusSnapshot(current, update, refreshCodes) : current;
            changed = stored === null || snapshot !== current;
            if (needsMigration || changed) {
              store.put(serializeCountryStatusSnapshot(snapshot), RECORD_KEY);
            }
          } catch (error) {
            reject(error);
            transaction.abort();
          }
        };
      },
    );
    if (result.legacyValue !== null) {
      try {
        if (window.localStorage.getItem(COUNTRY_STATUSES_KEY) === result.legacyValue) {
          window.localStorage.removeItem(COUNTRY_STATUSES_KEY);
        }
      } catch {
        // The committed IndexedDB copy is authoritative after migration.
      }
    }
    if (result.changed) {
      notifyOtherTabs();
    }
    return result.snapshot;
  } finally {
    database.close();
  }
}

function notifyOtherTabs() {
  // A notification failure must not turn a committed transaction into a failed save.
  try {
    const channel = new BroadcastChannel(COUNTRY_STATUSES_KEY);
    try {
      channel.postMessage(tabId);
    } finally {
      channel.close();
    }
  } catch {
    // Tabs also refresh on focus when BroadcastChannel is unavailable.
  }
}

export async function getStoredTravelHistory({ discardCorrupt = false } = {}): Promise<TravelHistory> {
  const snapshot = await accessStatuses(undefined, { recoverCorrupt: discardCorrupt });
  return { statuses: snapshot.statuses, regionStatuses: snapshot.regionStatuses };
}

export async function getStoredCountryStatuses({ discardCorrupt = false } = {}): Promise<CountryStatusMap> {
  return (await getStoredTravelHistory({ discardCorrupt })).statuses;
}

export function updateStoredCountryStatuses(
  update: UpdateCountryStatuses,
  options?: CountryStatusUpdateOptions,
) {
  return accessStatuses(update, options);
}

export function subscribeToStoredCountryStatuses(onChange: () => void): () => void {
  let channel: BroadcastChannel | undefined;
  try {
    channel = new BroadcastChannel(COUNTRY_STATUSES_KEY);
    channel.addEventListener("message", ({ data }) => {
      if (data !== tabId) {
        onChange();
      }
    });
  } catch {
    // Focus still refreshes the tab.
  }
  window.addEventListener("focus", onChange);
  return () => {
    channel?.close();
    window.removeEventListener("focus", onChange);
  };
}
