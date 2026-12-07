import { isStoredCountryStatus } from "../utils/countryHelpers";
import { parseVisitDates, type VisitDates } from "../utils/visitDates";
import { regionsByCode } from "../data/regions";
import type { CountryStatusMap, RegionStatusMap } from "../theme/types";

export type CountryNotes = Partial<Record<string, string>>;
export const MAX_COUNTRY_NOTE_LENGTH = 2000;

export const COUNTRY_STATUSES_KEY = "world-traveler/country-statuses";
const REVISIONS_KEY = "$revisions";
const REGIONS_KEY = "$regions";

type CountryRevisions = Partial<Record<string, string>>;

export interface TravelHistory {
  statuses: CountryStatusMap;
  regionStatuses: RegionStatusMap;
  visitDates?: VisitDates;
  ignoredVisitDates?: VisitDates;
  notes?: CountryNotes;
  homeCountry?: string | null;
  territoryParents?: Record<string, string>;
}

export interface CountryStatusSnapshot extends TravelHistory {
  revisions: CountryRevisions;
}

export type UpdateCountryStatuses = (
  current: CountryStatusMap,
  revisions: Readonly<CountryRevisions>,
  currentRegions: RegionStatusMap,
  snapshot: Readonly<CountryStatusSnapshot>,
) => CountryStatusMap | TravelHistory;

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

export function parseCountryNotes(value: unknown): CountryNotes {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value)
      .filter(([code, note]) => /^[A-Z0-9]{2,5}$/.test(code) && typeof note === "string")
      .map(([code, note]) => [code, (note as string).trim().slice(0, MAX_COUNTRY_NOTE_LENGTH)])
      .filter(([, note]) => note.length > 0),
  );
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
      ([key, status]) => !key.startsWith("$") && isStoredCountryStatus(status),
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
  const visitDates = parseVisitDates(record.$visitDates);
  const ignoredVisitDates = parseVisitDates(record.$ignoredVisitDates);
  const notes = parseCountryNotes(record.$notes);
  const homeCountry = record.$homeCountry;
  const territoryParents = record.$territoryParents;
  return {
    statuses,
    regionStatuses,
    revisions,
    ...(Object.keys(visitDates).length > 0 && { visitDates }),
    ...(Object.keys(ignoredVisitDates).length > 0 && { ignoredVisitDates }),
    ...(Object.keys(notes).length > 0 && { notes }),
    ...(typeof homeCountry === "string" && /^[A-Z]{2}$/.test(homeCountry) && { homeCountry }),
    ...(territoryParents !== null && typeof territoryParents === "object" && !Array.isArray(territoryParents) && {
      territoryParents: Object.fromEntries(
        Object.entries(territoryParents).filter(([code, parent]) =>
          /^[A-Z0-9]{2,5}$/.test(code) && typeof parent === "string" && /^[A-Z0-9]{2,5}$/.test(parent),
        ),
      ),
    }),
  };
}

function isCombinedUpdateResult(
  value: CountryStatusMap | TravelHistory,
): value is TravelHistory {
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

function getChangedVisitCodes(previous: VisitDates = {}, next: VisitDates = {}): string[] {
  if (previous === next) {
    return [];
  }
  return [...new Set([...Object.keys(previous), ...Object.keys(next)])].filter((code) => {
    const before = previous[code] ?? [];
    const after = next[code] ?? [];
    return before.length !== after.length || before.some((date, index) => date !== after[index]);
  });
}

function getChangedNoteCodes(previous: CountryNotes = {}, next: CountryNotes = {}): string[] {
  if (previous === next) {
    return [];
  }
  return [...new Set([...Object.keys(previous), ...Object.keys(next)])].filter(
    (code) => previous[code] !== next[code],
  );
}

export function updateCountryStatusSnapshot(
  current: CountryStatusSnapshot,
  update: UpdateCountryStatuses,
  refreshCodes: readonly string[] = [],
): CountryStatusSnapshot {
  const result = update(current.statuses, current.revisions, current.regionStatuses, current);
  const statuses = isCombinedUpdateResult(result) ? result.statuses : result;
  const regionStatuses = isCombinedUpdateResult(result) ? result.regionStatuses : current.regionStatuses;

  const travelSettings = isCombinedUpdateResult(result) ? result : current;
  const visitDates = travelSettings.visitDates ?? current.visitDates;
  const ignoredVisitDates = travelSettings.ignoredVisitDates ?? current.ignoredVisitDates;
  const notes = travelSettings.notes ?? current.notes;
  const homeCountry = travelSettings.homeCountry === undefined ? current.homeCountry : travelSettings.homeCountry;
  const territoryParents = travelSettings.territoryParents ?? current.territoryParents;
  const codes = new Set([
    ...refreshCodes,
    ...getChangedVisitCodes(current.visitDates, visitDates),
    ...getChangedVisitCodes(current.ignoredVisitDates, ignoredVisitDates),
    ...getChangedNoteCodes(current.notes, notes),
  ]);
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

  if (codes.size === 0 && !regionsChanged && visitDates === current.visitDates &&
    ignoredVisitDates === current.ignoredVisitDates && notes === current.notes &&
    homeCountry === current.homeCountry && territoryParents === current.territoryParents) {
    return current;
  }

  const revision = `${Date.now()}-${Math.random()}`;
  // Keep the revision after clearing a country so older Undo notices also expire.
  const revisions = codes.size > 0
    ? { ...current.revisions, ...Object.fromEntries([...codes].map((code) => [code, revision])) }
    : current.revisions;
  return {
    statuses,
    regionStatuses,
    revisions,
    ...(visitDates && Object.keys(visitDates).length > 0 && { visitDates }),
    ...(ignoredVisitDates && Object.keys(ignoredVisitDates).length > 0 && { ignoredVisitDates }),
    ...(notes && Object.keys(notes).length > 0 && { notes }),
    ...(homeCountry && { homeCountry }),
    ...(territoryParents && { territoryParents }),
  };
}

export function serializeCountryStatusSnapshot({
  statuses,
  regionStatuses,
  revisions,
  visitDates,
  ignoredVisitDates,
  notes,
  homeCountry,
  territoryParents,
}: CountryStatusSnapshot): string {
  // Older clients still read the top-level statuses and ignore metadata keys.
  const payload: Record<string, unknown> = {
    ...statuses,
    [REVISIONS_KEY]: revisions,
  };
  if (Object.keys(regionStatuses).length > 0) {
    payload[REGIONS_KEY] = regionStatuses;
  }
  if (visitDates && Object.keys(visitDates).length > 0) {
    payload.$visitDates = visitDates;
  }
  if (ignoredVisitDates && Object.keys(ignoredVisitDates).length > 0) {
    payload.$ignoredVisitDates = ignoredVisitDates;
  }
  if (notes && Object.keys(notes).length > 0) {
    payload.$notes = notes;
  }
  if (homeCountry) {
    payload.$homeCountry = homeCountry;
  }
  if (territoryParents && Object.keys(territoryParents).length > 0) {
    payload.$territoryParents = territoryParents;
  }
  return JSON.stringify(payload);
}

export function travelHistoryFromSnapshot({
  statuses,
  regionStatuses,
  visitDates,
  ignoredVisitDates,
  notes,
  homeCountry,
  territoryParents,
}: CountryStatusSnapshot): TravelHistory {
  return {
    statuses,
    regionStatuses,
    ...(visitDates && { visitDates }),
    ...(ignoredVisitDates && { ignoredVisitDates }),
    ...(notes && Object.keys(notes).length > 0 && { notes }),
    ...(homeCountry && { homeCountry }),
    ...(territoryParents && { territoryParents }),
  };
}
