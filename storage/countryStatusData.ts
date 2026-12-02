import type { CountryStatusMap } from "../theme/types";

export const COUNTRY_STATUSES_KEY = "world-traveler/country-statuses";

export class CorruptCountryStatusesError extends Error {
  constructor() {
    super("Invalid saved country statuses.");
  }
}

export function parseStoredCountryStatuses(value: string | null): CountryStatusMap | null {
  if (value === null) {
    return {};
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return null;
  }
  return Object.fromEntries(
    Object.entries(parsed).filter(([, status]) => status === "visited" || status === "wishlisted"),
  );
}

export type UpdateCountryStatuses = (current: CountryStatusMap) => CountryStatusMap;
