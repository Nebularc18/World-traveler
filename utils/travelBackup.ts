import { isStoredCountryStatus } from "./countryHelpers";
import { disputedTerritoryOptions } from "./territoryCounting";
import { isVisitDate, parseVisitDates } from "./visitDates";
import { countries } from "../data/countries";
import { regionsByCode } from "../data/regions";
import { parseCountryNotes, type TravelHistory } from "../storage/countryStatusData";
import type { CountryStatusMap, RegionStatusMap } from "../theme/types";

const FORMAT = "world-traveler";
const VERSION_1 = 1;
const VERSION_2 = 2;
const VERSION_3 = 3;
const countryCodes = new Set(countries.map(({ code }) => code));
export const MAX_BACKUP_BYTES = 4 * 1024 * 1024;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export class InvalidBackupError extends Error {}

function isTravelHistory(value: CountryStatusMap | TravelHistory): value is TravelHistory {
  return (
    isRecord(value) &&
    "statuses" in value &&
    "regionStatuses" in value &&
    isRecord(value.statuses) &&
    isRecord(value.regionStatuses)
  );
}

export function serializeTravelBackup(
  statusesOrHistory: CountryStatusMap | TravelHistory,
  regionStatusesInput?: RegionStatusMap,
): string {
  const isHistoryObject = regionStatusesInput === undefined && isTravelHistory(statusesOrHistory);

  const statuses: CountryStatusMap = isHistoryObject
    ? statusesOrHistory.statuses
    : (statusesOrHistory as CountryStatusMap);
  const regionStatuses: RegionStatusMap = isHistoryObject
    ? statusesOrHistory.regionStatuses
    : (regionStatusesInput ?? {});

  const trackedStatuses = Object.fromEntries(
    countries.flatMap(({ code }) => {
      const status = statuses[code];
      return status ? [[code, status]] : [];
    }),
  );
  const trackedRegions = Object.fromEntries(
    Object.entries(regionStatuses)
      .filter(([code, status]) => Boolean(regionsByCode[code]) && (status === "visited" || status === "wishlisted"))
      .sort(([left], [right]) => left.localeCompare(right)),
  );

  const hasExtendedStatus = Object.values(trackedStatuses).some(
    (status) => status === "lived" || status === "transited",
  );

  if (isHistoryObject) {
    const { visitDates, ignoredVisitDates, notes, homeCountry, territoryParents } = statusesOrHistory;
    if (
      hasExtendedStatus ||
      Object.keys(visitDates ?? {}).length > 0 ||
      Object.keys(ignoredVisitDates ?? {}).length > 0 ||
      Object.keys(notes ?? {}).length > 0 ||
      homeCountry ||
      Object.keys(territoryParents ?? {}).length > 0
    ) {
      return `${JSON.stringify({
        format: FORMAT,
        version: VERSION_3,
        statuses: trackedStatuses,
        regionStatuses: trackedRegions,
        visitDates,
        ignoredVisitDates,
        notes,
        homeCountry: homeCountry ?? undefined,
        territoryParents,
      }, null, 2)}\n`;
    }
  } else if (hasExtendedStatus) {
    return `${JSON.stringify({
      format: FORMAT,
      version: VERSION_3,
      statuses: trackedStatuses,
      regionStatuses: trackedRegions,
    }, null, 2)}\n`;
  }

  if (Object.keys(trackedRegions).length === 0) {
    return `${JSON.stringify({ format: FORMAT, version: VERSION_1, statuses: trackedStatuses }, null, 2)}\n`;
  }

  return `${JSON.stringify(
    { format: FORMAT, version: VERSION_2, statuses: trackedStatuses, regionStatuses: trackedRegions },
    null,
    2,
  )}\n`;
}

export function parseTravelBackupHistory(content: string): TravelHistory {
  let value: unknown;
  try {
    value = JSON.parse(content);
  } catch {
    throw new InvalidBackupError("This file is not a valid JSON backup.");
  }
  if (!isRecord(value) || value.format !== FORMAT) {
    throw new InvalidBackupError("Choose a backup exported from World Traveler.");
  }
  if (value.version !== VERSION_1 && value.version !== VERSION_2 && value.version !== VERSION_3) {
    throw new InvalidBackupError("This version of World Traveler cannot read that backup.");
  }
  if (!isRecord(value.statuses)) {
    throw new InvalidBackupError("The backup is missing its country statuses.");
  }

  const statuses: CountryStatusMap = {};
  for (const [code, status] of Object.entries(value.statuses)) {
    if (!countryCodes.has(code) || !isStoredCountryStatus(status)) {
      throw new InvalidBackupError("The backup contains an invalid country or status.");
    }
    statuses[code] = status;
  }

  const regionStatuses: RegionStatusMap = {};
  if (value.version >= VERSION_2) {
    if (value.regionStatuses !== undefined) {
      if (!isRecord(value.regionStatuses)) {
        throw new InvalidBackupError("The backup has an invalid regions section.");
      }
      for (const [code, status] of Object.entries(value.regionStatuses)) {
        if (!regionsByCode[code] || (status !== "visited" && status !== "wishlisted")) {
          throw new InvalidBackupError("The backup contains an invalid region or status.");
        }
        regionStatuses[code] = status;
      }
    }
  }

  if (value.version < VERSION_3) {
    return { statuses, regionStatuses };
  }

  const { homeCountry, territoryParents } = value;
  if (homeCountry !== undefined && (typeof homeCountry !== "string" || !countryCodes.has(homeCountry))) {
    throw new InvalidBackupError("The backup contains an invalid home country.");
  }
  if (territoryParents !== undefined && (!isRecord(territoryParents) ||
    Object.entries(territoryParents).some(([code, parent]) => {
      const options = disputedTerritoryOptions[code];
      return !options || typeof parent !== "string" || (parent !== code && !options.choices.includes(parent));
    }))) {
    throw new InvalidBackupError("The backup contains an invalid territory preference.");
  }

  return {
    statuses,
    regionStatuses,
    ...(value.visitDates !== undefined && { visitDates: readBackupDates(value.visitDates) }),
    ...(value.ignoredVisitDates !== undefined && { ignoredVisitDates: readBackupDates(value.ignoredVisitDates) }),
    ...(value.notes !== undefined && { notes: readBackupNotes(value.notes) }),
    ...(homeCountry && { homeCountry }),
    ...(territoryParents && { territoryParents: territoryParents as Record<string, string> }),
  };
}

function readBackupNotes(value: unknown) {
  if (!isRecord(value) || Object.entries(value).some(
    ([code, note]) => !countryCodes.has(code) || typeof note !== "string",
  )) {
    throw new InvalidBackupError("The backup contains invalid country notes.");
  }
  return parseCountryNotes(value);
}

function readBackupDates(value: unknown) {
  if (!isRecord(value) || Object.entries(value).some(
    ([code, dates]) => !countryCodes.has(code) || !Array.isArray(dates) || !dates.every(isVisitDate),
  )) {
    throw new InvalidBackupError("The backup contains invalid visit dates.");
  }
  return parseVisitDates(value);
}

export function parseTravelBackup(content: string): CountryStatusMap {
  return parseTravelBackupHistory(content).statuses;
}
