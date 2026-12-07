import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  normalizeRevisionTag,
  validateGeostatsFeedUrl,
  validateGeostatsToken,
  type GeostatsSyncConfig,
} from "../utils/geostatsSync";

export const GEOSTATS_SYNC_STORAGE_KEY = "world-traveler/geostats-sync";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseOptionalString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function parseNonNegativeInteger(value: unknown): number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : 0;
}

export function parseStoredGeostatsSyncConfig(raw: string | null): GeostatsSyncConfig | null {
  if (raw === null) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed)) {
    return null;
  }

  try {
    const feedUrl = validateGeostatsFeedUrl(typeof parsed.feedUrl === "string" ? parsed.feedUrl : "");
    const token = validateGeostatsToken(typeof parsed.token === "string" ? parsed.token : "");

    return {
      feedUrl,
      token,
      lastRevision: normalizeRevisionTag(typeof parsed.lastRevision === "string" ? parsed.lastRevision : null),
      ...(parsed.lastHomeCountry !== undefined && { lastHomeCountry: parseOptionalString(parsed.lastHomeCountry) }),
      lastCheckedAt: parseOptionalString(parsed.lastCheckedAt),
      lastSyncedAt: parseOptionalString(parsed.lastSyncedAt),
      lastAddedCount: parseNonNegativeInteger(parsed.lastAddedCount),
      lastError: parseOptionalString(parsed.lastError),
    };
  } catch {
    return null;
  }
}

export async function getStoredGeostatsSyncConfig(): Promise<GeostatsSyncConfig | null> {
  try {
    return parseStoredGeostatsSyncConfig(await AsyncStorage.getItem(GEOSTATS_SYNC_STORAGE_KEY));
  } catch {
    return null;
  }
}

export async function saveStoredGeostatsSyncConfig(config: GeostatsSyncConfig): Promise<void> {
  const sanitized: GeostatsSyncConfig = {
    feedUrl: validateGeostatsFeedUrl(config.feedUrl),
    token: validateGeostatsToken(config.token),
    lastRevision: normalizeRevisionTag(config.lastRevision),
    ...(config.lastHomeCountry !== undefined && { lastHomeCountry: parseOptionalString(config.lastHomeCountry) }),
    lastCheckedAt: parseOptionalString(config.lastCheckedAt),
    lastSyncedAt: parseOptionalString(config.lastSyncedAt),
    lastAddedCount: parseNonNegativeInteger(config.lastAddedCount),
    lastError: parseOptionalString(config.lastError),
  };

  try {
    await AsyncStorage.setItem(GEOSTATS_SYNC_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    throw new Error("Failed to save Geostats sync settings.");
  }
}

export async function clearStoredGeostatsSyncConfig(): Promise<void> {
  try {
    await AsyncStorage.removeItem(GEOSTATS_SYNC_STORAGE_KEY);
  } catch {
    throw new Error("Failed to clear Geostats sync settings.");
  }
}
