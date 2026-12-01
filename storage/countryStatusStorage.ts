import AsyncStorage from "@react-native-async-storage/async-storage";

import type { CountryStatusMap } from "../theme/types";

const COUNTRY_STATUSES_KEY = "world-traveler/country-statuses";
function sanitizeCountryStatusMap(value: unknown): CountryStatusMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid saved country statuses.");
  }

  return Object.fromEntries(
    Object.entries(value).filter(([, status]) => status === "visited" || status === "wishlisted"),
  );
}

export async function getStoredCountryStatuses(): Promise<CountryStatusMap> {
  const value = await AsyncStorage.getItem(COUNTRY_STATUSES_KEY);
  return value === null ? {} : sanitizeCountryStatusMap(JSON.parse(value));
}

export async function setStoredCountryStatuses(value: CountryStatusMap): Promise<void> {
  try {
    await AsyncStorage.setItem(COUNTRY_STATUSES_KEY, JSON.stringify(value));
  } catch {
    throw new Error("Failed to persist country statuses.");
  }
}
