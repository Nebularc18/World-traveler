import { getRegionsForCountry, regionsByCode } from "../data/regions";
import type { CountryStatusMap, RegionStatus, RegionStatusMap } from "../theme/types";

export interface CountryRegionCounts {
  visited: number;
  wishlisted: number;
  total: number;
}

export function applyRegionStatus(
  current: RegionStatusMap,
  regionCode: string,
  status: RegionStatus,
): RegionStatusMap {
  if (!regionsByCode[regionCode]) {
    return current;
  }
  if ((current[regionCode] ?? "unmarked") === status) {
    return current;
  }
  const updated = { ...current };
  if (status === "unmarked") {
    delete updated[regionCode];
  } else {
    updated[regionCode] = status;
  }
  return updated;
}

export function applyRegionStatusWithCountry(
  currentCountries: CountryStatusMap,
  currentRegions: RegionStatusMap,
  regionCode: string,
  status: RegionStatus,
): { statuses: CountryStatusMap; regionStatuses: RegionStatusMap } {
  const region = regionsByCode[regionCode];
  if (!region) {
    return { statuses: currentCountries, regionStatuses: currentRegions };
  }
  const regionStatuses = applyRegionStatus(currentRegions, regionCode, status);
  let statuses = currentCountries;
  if (
    status === "visited" &&
    currentCountries[region.countryCode] !== "visited" &&
    currentCountries[region.countryCode] !== "lived"
  ) {
    statuses = { ...currentCountries, [region.countryCode]: "visited" };
  }
  return { statuses, regionStatuses };
}

export function clearCountryRegionStatuses(
  current: RegionStatusMap,
  countryCode: string,
): RegionStatusMap {
  const countryRegions = getRegionsForCountry(countryCode);
  if (countryRegions.length === 0) {
    return current;
  }
  let updated: RegionStatusMap | null = null;
  for (const region of countryRegions) {
    if (current[region.code] !== undefined) {
      if (!updated) {
        updated = { ...current };
      }
      delete updated[region.code];
    }
  }
  return updated ?? current;
}

export function setAllCountryRegionStatuses(
  current: RegionStatusMap,
  countryCode: string,
  status: RegionStatus,
): RegionStatusMap {
  const countryRegions = getRegionsForCountry(countryCode);
  if (countryRegions.length === 0) {
    return current;
  }
  if (status === "unmarked") {
    return clearCountryRegionStatuses(current, countryCode);
  }
  let updated: RegionStatusMap | null = null;
  for (const region of countryRegions) {
    if (current[region.code] !== status) {
      if (!updated) {
        updated = { ...current };
      }
      updated[region.code] = status;
    }
  }
  return updated ?? current;
}

export function extractCountryRegionStatuses(
  current: RegionStatusMap,
  countryCode: string,
): RegionStatusMap {
  const result: RegionStatusMap = {};
  for (const region of getRegionsForCountry(countryCode)) {
    const status = current[region.code];
    if (status) {
      result[region.code] = status;
    }
  }
  return result;
}

export function restoreCountryRegionStatuses(
  current: RegionStatusMap,
  countryCode: string,
  previousCountryRegions: RegionStatusMap,
): RegionStatusMap {
  const cleared = clearCountryRegionStatuses(current, countryCode);
  const entries = Object.entries(previousCountryRegions);
  if (entries.length === 0) {
    return cleared;
  }
  return { ...cleared, ...previousCountryRegions };
}

export function countCountryRegions(
  regionStatuses: RegionStatusMap,
  countryCode: string,
): CountryRegionCounts {
  const countryRegions = getRegionsForCountry(countryCode);
  let visited = 0;
  let wishlisted = 0;
  for (const region of countryRegions) {
    const status = regionStatuses[region.code];
    if (status === "visited") {
      visited += 1;
    } else if (status === "wishlisted") {
      wishlisted += 1;
    }
  }
  return { visited, wishlisted, total: countryRegions.length };
}

export function countRegionsByCountry(
  regionStatuses: RegionStatusMap,
): Map<string, { visited: number; wishlisted: number }> {
  const countsByCountry = new Map<string, { visited: number; wishlisted: number }>();
  for (const [regionCode, status] of Object.entries(regionStatuses)) {
    if (status !== "visited" && status !== "wishlisted") {
      continue;
    }
    const region = regionsByCode[regionCode];
    if (!region) {
      continue;
    }
    let entry = countsByCountry.get(region.countryCode);
    if (!entry) {
      entry = { visited: 0, wishlisted: 0 };
      countsByCountry.set(region.countryCode, entry);
    }
    if (status === "visited") {
      entry.visited += 1;
    } else {
      entry.wishlisted += 1;
    }
  }
  return countsByCountry;
}
