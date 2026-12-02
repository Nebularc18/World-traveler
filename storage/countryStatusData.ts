import type { CountryStatusMap } from "../theme/types";

export const COUNTRY_STATUSES_KEY = "world-traveler/country-statuses";
const REVISIONS_KEY = "$revisions";

type CountryRevisions = Partial<Record<string, string>>;

export interface CountryStatusSnapshot {
  statuses: CountryStatusMap;
  revisions: CountryRevisions;
}

export type UpdateCountryStatuses = (
  current: CountryStatusMap,
  revisions: Readonly<CountryRevisions>,
) => CountryStatusMap;

export interface CountryStatusUpdateOptions {
  recoverCorrupt?: boolean;
  refreshCodes?: readonly string[];
}

export const EMPTY_COUNTRY_STATUS_SNAPSHOT: CountryStatusSnapshot = { statuses: {}, revisions: {} };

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
  const statuses = Object.fromEntries(
    Object.entries(parsed).filter(([, status]) => status === "visited" || status === "wishlisted"),
  );
  const rawRevisions = (parsed as Record<string, unknown>)[REVISIONS_KEY];
  const revisions = rawRevisions && typeof rawRevisions === "object" && !Array.isArray(rawRevisions)
    ? Object.fromEntries(Object.entries(rawRevisions).filter(([, revision]) => typeof revision === "string"))
    : {};
  return { statuses, revisions };
}

export function updateCountryStatusSnapshot(
  current: CountryStatusSnapshot,
  update: UpdateCountryStatuses,
  refreshCodes: readonly string[] = [],
): CountryStatusSnapshot {
  const statuses = update(current.statuses, current.revisions);
  const codes = new Set(refreshCodes);
  for (const code of [...Object.keys(current.statuses), ...Object.keys(statuses)]) {
    if (statuses[code] !== current.statuses[code]) {
      codes.add(code);
    }
  }
  if (codes.size === 0) {
    return current;
  }

  const revision = `${Date.now()}-${Math.random()}`;
  // Keep the revision after clearing a country so older Undo notices also expire.
  const revisions = { ...current.revisions, ...Object.fromEntries([...codes].map((code) => [code, revision])) };
  return { statuses, revisions };
}

export function serializeCountryStatusSnapshot({ statuses, revisions }: CountryStatusSnapshot): string {
  // Older clients still read the top-level statuses and ignore this metadata.
  return JSON.stringify({ ...statuses, [REVISIONS_KEY]: revisions });
}
