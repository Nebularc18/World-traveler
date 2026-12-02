import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CountryStatusMap } from "../theme/types";
import {
  COUNTRY_STATUSES_KEY,
  CorruptCountryStatusesError,
  parseStoredCountryStatuses,
  type UpdateCountryStatuses,
} from "./countryStatusData";

export { CorruptCountryStatusesError } from "./countryStatusData";

export async function getStoredCountryStatuses(
  { discardCorrupt = false } = {},
): Promise<CountryStatusMap> {
  const statuses = parseStoredCountryStatuses(await AsyncStorage.getItem(COUNTRY_STATUSES_KEY));
  if (statuses !== null) {
    return statuses;
  }
  if (!discardCorrupt) {
    throw new CorruptCountryStatusesError();
  }
  await AsyncStorage.removeItem(COUNTRY_STATUSES_KEY);
  return {};
}

export async function updateStoredCountryStatuses(
  update: UpdateCountryStatuses,
  { recoverCorrupt = false } = {},
): Promise<CountryStatusMap> {
  const stored = parseStoredCountryStatuses(await AsyncStorage.getItem(COUNTRY_STATUSES_KEY));
  if (stored === null && !recoverCorrupt) {
    throw new CorruptCountryStatusesError();
  }
  const current = stored ?? {};
  const next = update(current);
  if (stored === null || next !== current) {
    await AsyncStorage.setItem(COUNTRY_STATUSES_KEY, JSON.stringify(next));
  }
  return next;
}

export function subscribeToStoredCountryStatuses(_onChange: () => void): () => void {
  return () => undefined;
}
