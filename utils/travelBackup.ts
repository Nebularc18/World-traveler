import { countries } from "../data/countries";
import { regionsByCode } from "../data/regions";
import type { TravelHistory } from "../storage/countryStatusData";
import type { CountryStatusMap, RegionStatusMap } from "../theme/types";

const FORMAT = "world-traveler";
const VERSION_1 = 1;
const VERSION_2 = 2;
const countryCodes = new Set(countries.map(({ code }) => code));
export const MAX_BACKUP_BYTES = 512 * 1024;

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
  if (value.version !== VERSION_1 && value.version !== VERSION_2) {
    throw new InvalidBackupError("This version of World Traveler cannot read that backup.");
  }
  if (!isRecord(value.statuses)) {
    throw new InvalidBackupError("The backup is missing its country statuses.");
  }

  const statuses: CountryStatusMap = {};
  for (const [code, status] of Object.entries(value.statuses)) {
    if (!countryCodes.has(code) || (status !== "visited" && status !== "wishlisted")) {
      throw new InvalidBackupError("The backup contains an invalid country or status.");
    }
    statuses[code] = status;
  }

  const regionStatuses: RegionStatusMap = {};
  if (value.version === VERSION_2) {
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

  return { statuses, regionStatuses };
}

export function parseTravelBackup(content: string): CountryStatusMap {
  return parseTravelBackupHistory(content).statuses;
}
