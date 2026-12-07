import { regionsByCode } from "../data/regions";
import type { CountryStatusMap, RegionStatusMap } from "../theme/types";

export const COUNTRY_STATUSES_KEY = "world-traveler/country-statuses";
const REVISIONS_KEY = "$revisions";
const REGIONS_KEY = "$regions";

type CountryRevisions = Partial<Record<string, string>>;

export interface TravelHistory {
  statuses: CountryStatusMap;
  regionStatuses: RegionStatusMap;
}

export interface CountryStatusSnapshot {
  statuses: CountryStatusMap;
  regionStatuses: RegionStatusMap;
  revisions: CountryRevisions;
}

export type UpdateCountryStatuses = (
  current: CountryStatusMap,
  revisions: Readonly<CountryRevisions>,
  currentRegions: RegionStatusMap,
) => CountryStatusMap | { statuses: CountryStatusMap; regionStatuses: RegionStatusMap };

export interface CountryStatusUpdateOptions {
  recoverCorrupt?: boolean;
  refreshCodes?: readonly string[];
}

export const EMPTY_COUNTRY_STATUS_SNAPSHOT: CountryStatusSnapshot = {
  statuses: {},
  regionStatuses: {},
  revisions: {},
};

export class CorruptCountryStatusesError extends Error {
  constructor() {
    super("Invalid saved country statuses.");
  }
}

export function parseStoredCountryStatuses(value: string | null): CountryStatusSnapshot | null {
  if (value === null) {
    return EMPTY_COUNTRY_STATUS_SNAPSHOT;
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
  const record = parsed as Record<string, unknown>;
  const statuses = Object.fromEntries(
    Object.entries(record).filter(
      ([key, status]) => !key.startsWith("$") && (status === "visited" || status === "wishlisted"),
    ),
  ) as CountryStatusMap;
  const rawRevisions = record[REVISIONS_KEY];
  const revisions = rawRevisions && typeof rawRevisions === "object" && !Array.isArray(rawRevisions)
    ? Object.fromEntries(Object.entries(rawRevisions).filter(([, revision]) => typeof revision === "string"))
    : {};
  const rawRegions = record[REGIONS_KEY];
  const regionStatuses = rawRegions && typeof rawRegions === "object" && !Array.isArray(rawRegions)
    ? (Object.fromEntries(
        Object.entries(rawRegions).filter(([, status]) => status === "visited" || status === "wishlisted"),
      ) as RegionStatusMap)
    : {};
  return { statuses, regionStatuses, revisions };
}

function isCombinedUpdateResult(
  value: CountryStatusMap | { statuses: CountryStatusMap; regionStatuses: RegionStatusMap },
): value is { statuses: CountryStatusMap; regionStatuses: RegionStatusMap } {
  return (
    "statuses" in value &&
    "regionStatuses" in value &&
    typeof value.statuses === "object" &&
    typeof value.regionStatuses === "object"
  );
}

function getChangedRegionCountryCodes(previous: RegionStatusMap, next: RegionStatusMap): string[] {
  if (previous === next) {
    return [];
  }
  const changedCountries = new Set<string>();
  const keys = new Set([...Object.keys(previous), ...Object.keys(next)]);
  for (const key of keys) {
    if (previous[key] !== next[key]) {
      const countryCode = regionsByCode[key]?.countryCode;
      if (countryCode) {
        changedCountries.add(countryCode);
      }
    }
  }
  return [...changedCountries];
}

export function updateCountryStatusSnapshot(
  current: CountryStatusSnapshot,
  update: UpdateCountryStatuses,
  refreshCodes: readonly string[] = [],
): CountryStatusSnapshot {
  const result = update(current.statuses, current.revisions, current.regionStatuses);
  const statuses = isCombinedUpdateResult(result) ? result.statuses : result;
  const regionStatuses = isCombinedUpdateResult(result) ? result.regionStatuses : current.regionStatuses;

  const codes = new Set(refreshCodes);
  for (const code of [...Object.keys(current.statuses), ...Object.keys(statuses)]) {
    if (statuses[code] !== current.statuses[code]) {
      codes.add(code);
    }
  }
  const changedRegionCountries = getChangedRegionCountryCodes(current.regionStatuses, regionStatuses);
  for (const countryCode of changedRegionCountries) {
    codes.add(countryCode);
  }
  const regionsChanged = changedRegionCountries.length > 0 || (
    current.regionStatuses !== regionStatuses &&
    Object.keys(current.regionStatuses).length !== Object.keys(regionStatuses).length
  );

  if (codes.size === 0 && !regionsChanged) {
    return current;
  }

  const revision = `${Date.now()}-${Math.random()}`;
  // Keep the revision after clearing a country so older Undo notices also expire.
  const revisions = codes.size > 0
    ? { ...current.revisions, ...Object.fromEntries([...codes].map((code) => [code, revision])) }
    : current.revisions;
  return { statuses, regionStatuses, revisions };
}

export function serializeCountryStatusSnapshot({
  statuses,
  regionStatuses,
  revisions,
}: CountryStatusSnapshot): string {
  // Older clients still read the top-level statuses and ignore metadata keys.
  const payload: Record<string, unknown> = {
    ...statuses,
    [REVISIONS_KEY]: revisions,
  };
  if (Object.keys(regionStatuses).length > 0) {
    payload[REGIONS_KEY] = regionStatuses;
  }
  return JSON.stringify(payload);
}
