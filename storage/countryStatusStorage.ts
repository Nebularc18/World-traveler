import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CountryStatusMap } from "../theme/types";
import {
  COUNTRY_STATUSES_KEY,
  CorruptCountryStatusesError,
  EMPTY_COUNTRY_STATUS_SNAPSHOT,
  parseStoredCountryStatuses,
  serializeCountryStatusSnapshot,
  updateCountryStatusSnapshot,
  travelHistoryFromSnapshot,
  type CountryStatusSnapshot,
  type CountryStatusUpdateOptions,
  type TravelHistory,
  type UpdateCountryStatuses,
} from "./countryStatusData";

export { CorruptCountryStatusesError, type TravelHistory } from "./countryStatusData";

let cachedSnapshot: CountryStatusSnapshot | null = null;

export async function getStoredTravelHistory(
  { discardCorrupt = false } = {},
): Promise<TravelHistory> {
  const snapshot = parseStoredCountryStatuses(await AsyncStorage.getItem(COUNTRY_STATUSES_KEY));
  if (snapshot !== null) {
    cachedSnapshot = snapshot;
    return travelHistoryFromSnapshot(snapshot);
  }
  cachedSnapshot = null;
  if (!discardCorrupt) {
    throw new CorruptCountryStatusesError();
  }
  await AsyncStorage.removeItem(COUNTRY_STATUSES_KEY);
  cachedSnapshot = EMPTY_COUNTRY_STATUS_SNAPSHOT;
  return { statuses: {}, regionStatuses: {} };
}

export async function getStoredCountryStatuses(
  options = {},
): Promise<CountryStatusMap> {
  return (await getStoredTravelHistory(options)).statuses;
}

export async function updateStoredCountryStatuses(
  update: UpdateCountryStatuses,
  { recoverCorrupt = false, refreshCodes }: CountryStatusUpdateOptions = {},
) {
  const stored =
    !recoverCorrupt && cachedSnapshot !== null
      ? cachedSnapshot
      : parseStoredCountryStatuses(await AsyncStorage.getItem(COUNTRY_STATUSES_KEY));
  if (stored === null && !recoverCorrupt) {
    cachedSnapshot = null;
    throw new CorruptCountryStatusesError();
  }
  const current = stored ?? EMPTY_COUNTRY_STATUS_SNAPSHOT;
  const next = updateCountryStatusSnapshot(current, update, refreshCodes);
  if (stored === null || next !== current) {
    try {
      await AsyncStorage.setItem(COUNTRY_STATUSES_KEY, serializeCountryStatusSnapshot(next));
      cachedSnapshot = next;
    } catch (error) {
      cachedSnapshot = null;
      throw error;
    }
  } else {
    cachedSnapshot = next;
  }
  return next;
}

export function subscribeToStoredCountryStatuses(_onChange: () => void): () => void {
  return () => undefined;
}
