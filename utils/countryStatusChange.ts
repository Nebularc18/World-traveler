import type { CountryStatus, CountryStatusMap, RegionStatusMap } from "../theme/types";

export interface CountryStatusChange {
  code: string;
  previous: CountryStatus;
  status: CountryStatus;
  revision: string;
  previousRegions?: RegionStatusMap;
}

export function applyCountryStatus(
  current: CountryStatusMap,
  code: string,
  status: CountryStatus,
): CountryStatusMap {
  if ((current[code] ?? "unmarked") === status) {
    return current;
  }
  const updated = { ...current };
  if (status === "unmarked") {
    delete updated[code];
  } else {
    updated[code] = status;
  }
  return updated;
}

export function revertCountryStatus(
  current: CountryStatusMap,
  change: CountryStatusChange,
  revision: string | undefined,
) {
  return revision === change.revision && (current[change.code] ?? "unmarked") === change.status
    ? applyCountryStatus(current, change.code, change.previous)
    : current;
}
