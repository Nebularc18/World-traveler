import { countries } from "../data/countries";
import type { CountryStatusMap } from "../theme/types";

const FORMAT = "world-traveler";
const VERSION = 1;
const countryCodes = new Set(countries.map(({ code }) => code));
export const MAX_BACKUP_BYTES = 64 * 1024;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export class InvalidBackupError extends Error {}

export function serializeTravelBackup(statuses: CountryStatusMap): string {
  const trackedStatuses = Object.fromEntries(
    countries.flatMap(({ code }) => {
      const status = statuses[code];
      return status ? [[code, status]] : [];
    }),
  );
  return `${JSON.stringify({ format: FORMAT, version: VERSION, statuses: trackedStatuses }, null, 2)}\n`;
}

export function parseTravelBackup(content: string): CountryStatusMap {
  let value: unknown;
  try {
    value = JSON.parse(content);
  } catch {
    throw new InvalidBackupError("This file is not a valid JSON backup.");
  }
  if (!isRecord(value) || value.format !== FORMAT) {
    throw new InvalidBackupError("Choose a backup exported from World Traveler.");
  }
  if (value.version !== VERSION) {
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
  return statuses;
}
