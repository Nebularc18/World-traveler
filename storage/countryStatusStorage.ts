import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CountryStatusMap } from "../theme/types";
import {
  COUNTRY_STATUSES_KEY,
  CorruptCountryStatusesError,
  EMPTY_COUNTRY_STATUS_SNAPSHOT,
  parseStoredCountryStatuses,
  serializeCountryStatusSnapshot,
  updateCountryStatusSnapshot,
  type CountryStatusUpdateOptions,
  type TravelHistory,
  type UpdateCountryStatuses,
} from "./countryStatusData";

export { CorruptCountryStatusesError, type TravelHistory } from "./countryStatusData";

export async function getStoredTravelHistory(
  { discardCorrupt = false } = {},
): Promise<TravelHistory> {
  const snapshot = parseStoredCountryStatuses(await AsyncStorage.getItem(COUNTRY_STATUSES_KEY));
  if (snapshot !== null) {
    return { statuses: snapshot.statuses, regionStatuses: snapshot.regionStatuses };
  }
  if (!discardCorrupt) {
    throw new CorruptCountryStatusesError();
  }
  await AsyncStorage.removeItem(COUNTRY_STATUSES_KEY);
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
  const stored = parseStoredCountryStatuses(await AsyncStorage.getItem(COUNTRY_STATUSES_KEY));
  if (stored === null && !recoverCorrupt) {
    throw new CorruptCountryStatusesError();
  }
  const current = stored ?? EMPTY_COUNTRY_STATUS_SNAPSHOT;
  const next = updateCountryStatusSnapshot(current, update, refreshCodes);
  if (stored === null || next !== current) {
    await AsyncStorage.setItem(COUNTRY_STATUSES_KEY, serializeCountryStatusSnapshot(next));
  }
  return next;
}

export function subscribeToStoredCountryStatuses(_onChange: () => void): () => void {
  return () => undefined;
}
