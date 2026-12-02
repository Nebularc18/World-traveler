import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CountryStatusMap } from "../theme/types";

const COUNTRY_STATUSES_KEY = "world-traveler/country-statuses";

export class CorruptCountryStatusesError extends Error {
  constructor() {
    super("Invalid saved country statuses.");
  }
}

function sanitizeCountryStatusMap(value: unknown): CountryStatusMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new CorruptCountryStatusesError();
  }

  return Object.fromEntries(
    Object.entries(value).filter(([, status]) => status === "visited" || status === "wishlisted"),
  );
}

export async function getStoredCountryStatuses(
  { discardCorrupt = false } = {},
): Promise<CountryStatusMap> {
  const value = await AsyncStorage.getItem(COUNTRY_STATUSES_KEY);
  if (value === null) {
    return {};
  }

  try {
    return sanitizeCountryStatusMap(JSON.parse(value));
  } catch (error) {
    if (!(error instanceof SyntaxError || error instanceof CorruptCountryStatusesError)) {
      throw error;
    }

    if (!discardCorrupt) {
      throw new CorruptCountryStatusesError();
    }

    await AsyncStorage.removeItem(COUNTRY_STATUSES_KEY);
    return {};
  }
}

export async function setStoredCountryStatuses(value: CountryStatusMap): Promise<void> {
  try {
    await AsyncStorage.setItem(COUNTRY_STATUSES_KEY, JSON.stringify(value));
  } catch {
    throw new Error("Failed to persist country statuses.");
  }
}
