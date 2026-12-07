import { countries } from "../data/countries";
import { mergeVisitDates, parseVisitDates, type VisitDates } from "./visitDates";
import type { TravelHistory } from "../storage/countryStatusData";
import type { CountryStatusMap } from "../theme/types";

export const GEOSTATS_PAYLOAD_FORMAT = "geostats-world-traveler";
export const GEOSTATS_PAYLOAD_VERSION = 1;
export const DEFAULT_GEOSTATS_TIMEOUT_MS = 15_000;
export const SUPPORTED_COUNTRY_CODES: ReadonlySet<string> = new Set(countries.map(({ code }) => code));

export interface GeostatsSyncConfig {
  feedUrl: string;
  token: string;
  lastRevision: string | null;
  lastHomeCountry?: string | null;
  lastCheckedAt: string | null;
  lastSyncedAt: string | null;
  lastAddedCount: number;
  lastError: string | null;
}

export interface GeostatsVisitedCountriesPayload {
  format: typeof GEOSTATS_PAYLOAD_FORMAT;
  version: typeof GEOSTATS_PAYLOAD_VERSION;
  revision: string;
  countries: string[];
  visitDates?: VisitDates;
  generatedAt: string | null;
}

export type GeostatsSyncErrorCode =
  | "invalid_url"
  | "invalid_token"
  | "unauthorized"
  | "http_error"
  | "network_error"
  | "invalid_payload"
  | "storage_error";

export class GeostatsSyncError extends Error {
  readonly code: GeostatsSyncErrorCode;
  readonly status?: number;

  constructor(code: GeostatsSyncErrorCode, message: string, status?: number) {
    super(message);
    this.name = "GeostatsSyncError";
    this.code = code;
    this.status = status;
  }
}

export interface MergeGeostatsResult {
  nextStatuses: CountryStatusMap;
  addedCodes: string[];
}

export type GeostatsFetchResult =
  | {
      status: "not_modified";
      revision: string | null;
    }
  | {
      status: "updated";
      revision: string;
      countries: string[];
      visitDates?: VisitDates;
      generatedAt: string | null;
    };

export interface GeostatsMergeSummary {
  addedCodes: string[];
  addedVisitDates: number;
}

export type GeostatsSyncRunResult =
  | {
      status: "not_modified";
      addedCodes: string[];
      config: GeostatsSyncConfig;
    }
  | {
      status: "updated";
      addedCodes: string[];
      addedVisitDates?: number;
      config: GeostatsSyncConfig;
    }
  | {
      status: "error";
      addedCodes: string[];
      error: string;
      errorCode: GeostatsSyncErrorCode;
      config: GeostatsSyncConfig;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function normalizeRevisionTag(value: string | null | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }
  let trimmed = value.trim();
  if (trimmed.startsWith("W/")) {
    trimmed = trimmed.slice(2).trim();
  }
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    trimmed = trimmed.slice(1, -1).trim();
  }
  return trimmed.length > 0 ? trimmed : null;
}

function isLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "[::1]"
  );
}

export function validateGeostatsFeedUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new GeostatsSyncError("invalid_url", "Enter a Geostats feed URL.");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new GeostatsSyncError("invalid_url", "Enter a valid https:// feed URL.");
  }

  if (parsed.protocol === "https:") {
    return parsed.toString();
  }

  if (parsed.protocol === "http:" && isLoopbackHostname(parsed.hostname)) {
    return parsed.toString();
  }

  if (parsed.protocol === "http:") {
    throw new GeostatsSyncError(
      "invalid_url",
      "Remote Geostats feeds must use https://. Plain http:// is only allowed for localhost.",
    );
  }

  throw new GeostatsSyncError("invalid_url", "Feed URL must use https:// (or http:// on localhost).");
}

export function isValidGeostatsFeedUrl(rawUrl: string): boolean {
  try {
    validateGeostatsFeedUrl(rawUrl);
    return true;
  } catch {
    return false;
  }
}

export function validateGeostatsToken(rawToken: string): string {
  const trimmed = rawToken.trim();
  if (!trimmed) {
    throw new GeostatsSyncError("invalid_token", "Enter your read-only Geostats token.");
  }
  return trimmed;
}

export function createGeostatsSyncConfig(feedUrl: string, token: string): GeostatsSyncConfig {
  return {
    feedUrl: validateGeostatsFeedUrl(feedUrl),
    token: validateGeostatsToken(token),
    lastRevision: null,
    lastCheckedAt: null,
    lastSyncedAt: null,
    lastAddedCount: 0,
    lastError: null,
  };
}

export function parseGeostatsDeepLinkParams(params: {
  url?: string | string[];
  token?: string | string[];
}): { feedUrl: string; token: string } {
  const rawUrl = Array.isArray(params.url) ? params.url[0] : params.url;
  const rawToken = Array.isArray(params.token) ? params.token[0] : params.token;

  return {
    feedUrl: validateGeostatsFeedUrl(typeof rawUrl === "string" ? rawUrl : ""),
    token: validateGeostatsToken(typeof rawToken === "string" ? rawToken : ""),
  };
}

export function parseGeostatsDeepLink(deepLinkUrl: string): { feedUrl: string; token: string } | null {
  let parsed: URL;
  try {
    parsed = new URL(deepLinkUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== "worldtraveler:") {
    return null;
  }

  const normalizedPath = `${parsed.hostname}${parsed.pathname}`.replace(/^\/+|\/+$/g, "");
  if (normalizedPath !== "sync/geostats") {
    return null;
  }

  try {
    return parseGeostatsDeepLinkParams({
      url: parsed.searchParams.get("url") ?? undefined,
      token: parsed.searchParams.get("token") ?? undefined,
    });
  } catch {
    return null;
  }
}

export function buildGeostatsRequestUrl(
  feedUrl: string, lastRevision: string | null, homeCountry?: string | null,
): string {
  const validUrl = validateGeostatsFeedUrl(feedUrl);
  const parsed = new URL(validUrl);
  const revision = normalizeRevisionTag(lastRevision);
  if (revision) {
    parsed.searchParams.set("sinceRevision", revision);
  }
  if (homeCountry !== undefined) {
    parsed.searchParams.set("includeVisitDates", "1");
  }
  if (homeCountry) {
    parsed.searchParams.set("excludeVisitDatesFor", homeCountry);
  }
  return parsed.toString();
}

export function parseGeostatsPayload(data: unknown): GeostatsVisitedCountriesPayload {
  if (!isRecord(data)) {
    throw new GeostatsSyncError("invalid_payload", "Geostats returned an invalid response payload.");
  }
  if (data.format !== GEOSTATS_PAYLOAD_FORMAT) {
    throw new GeostatsSyncError("invalid_payload", "Geostats returned an unrecognized sync format.");
  }
  if (data.version !== GEOSTATS_PAYLOAD_VERSION) {
    throw new GeostatsSyncError(
      "invalid_payload",
      "This version of World Traveler does not support that Geostats sync version.",
    );
  }

  const revision = normalizeRevisionTag(typeof data.revision === "string" ? data.revision : null);
  if (!revision) {
    throw new GeostatsSyncError("invalid_payload", "Geostats response is missing a valid revision.");
  }

  if (!Array.isArray(data.countries) || !data.countries.every((item) => typeof item === "string")) {
    throw new GeostatsSyncError("invalid_payload", "Geostats response is missing a valid countries list.");
  }

  return {
    format: GEOSTATS_PAYLOAD_FORMAT,
    version: GEOSTATS_PAYLOAD_VERSION,
    revision,
    countries: data.countries,
    ...(data.visitDates !== undefined && { visitDates: Object.fromEntries(
      Object.entries(parseVisitDates(data.visitDates)).filter(([code]) => SUPPORTED_COUNTRY_CODES.has(code)),
    ) }),
    generatedAt: typeof data.generatedAt === "string" ? data.generatedAt : null,
  };
}

export function mergeGeostatsVisitedCountries(
  currentStatuses: CountryStatusMap,
  incomingCodes: readonly string[],
  supportedCodes: ReadonlySet<string> = SUPPORTED_COUNTRY_CODES,
): MergeGeostatsResult {
  let nextStatuses: CountryStatusMap | null = null;
  const addedCodes: string[] = [];

  for (const rawCode of incomingCodes) {
    if (typeof rawCode !== "string") {
      continue;
    }
    const code = rawCode.trim().toUpperCase();
    if (!supportedCodes.has(code)) {
      continue;
    }
    // Mark any country that is not already visited or lived (unmarked/wishlisted/transited -> visited).
    if (currentStatuses[code] === "visited" || currentStatuses[code] === "lived") {
      continue;
    }
    if (nextStatuses?.[code] === "visited" || nextStatuses?.[code] === "lived") {
      continue;
    }
    if (!nextStatuses) {
      nextStatuses = { ...currentStatuses };
    }
    nextStatuses[code] = "visited";
    addedCodes.push(code);
  }

  return {
    nextStatuses: nextStatuses ?? currentStatuses,
    addedCodes,
  };
}

export function mergeGeostatsHistory(
  current: TravelHistory,
  codes: readonly string[],
  dates: VisitDates,
) {
  const includedCodes = codes.filter((code) => code.trim().toUpperCase() !== current.homeCountry);
  const { nextStatuses, addedCodes } = mergeGeostatsVisitedCountries(current.statuses, includedCodes);
  const currentDates = current.visitDates ?? {};
  const newDates: VisitDates = {};
  let addedVisitDates = 0;
  for (const [code, countryDates] of Object.entries(dates)) {
    if ((nextStatuses[code] !== "visited" && nextStatuses[code] !== "lived") || code === current.homeCountry) {
      continue;
    }
    const blockedDates = new Set([...(currentDates[code] ?? []), ...(current.ignoredVisitDates?.[code] ?? [])]);
    const additions = (countryDates ?? []).filter((date) => !blockedDates.has(date));
    if (additions.length > 0) {
      newDates[code] = additions;
      addedVisitDates += additions.length;
    }
  }

  return {
    nextStatuses,
    visitDates: addedVisitDates > 0 ? mergeVisitDates(currentDates, newDates) : current.visitDates,
    addedCodes,
    addedVisitDates,
  };
}

export interface FetchGeostatsOptions {
  homeCountry?: string | null;
  feedUrl: string;
  token: string;
  lastRevision: string | null;
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export async function fetchGeostatsVisitedCountries({
  feedUrl,
  token,
  lastRevision,
  homeCountry,
  fetchImpl = fetch,
  signal,
  timeoutMs = DEFAULT_GEOSTATS_TIMEOUT_MS,
}: FetchGeostatsOptions): Promise<GeostatsFetchResult> {
  const validToken = validateGeostatsToken(token);
  const revision = normalizeRevisionTag(lastRevision);
  const requestUrl = buildGeostatsRequestUrl(feedUrl, revision, homeCountry);

  const headers: Record<string, string> = {
    Accept: "application/json",
    Authorization: `Bearer ${validToken}`,
  };
  if (revision) {
    headers["If-None-Match"] = `"${revision}"`;
  }

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  let timedOut = false;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const onCallerAbort = () => controller?.abort();

  if (controller) {
    if (signal?.aborted) {
      controller.abort();
    } else if (signal) {
      signal.addEventListener("abort", onCallerAbort, { once: true });
    }
    if (timeoutMs > 0 && Number.isFinite(timeoutMs)) {
      timeoutId = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);
    }
  }

  const effectiveSignal = controller?.signal ?? signal;

  try {
    let response: Response;
    try {
      response = await fetchImpl(requestUrl, {
        method: "GET",
        headers,
        signal: effectiveSignal,
      });
    } catch {
      throw new GeostatsSyncError(
        "network_error",
        timedOut
          ? "Geostats request timed out. Check your connection and feed URL."
          : "Couldn't reach Geostats. Check your connection and feed URL.",
      );
    }

    if (response.status === 304) {
      return {
        status: "not_modified",
        revision: normalizeRevisionTag(response.headers?.get("etag")) ?? revision,
      };
    }

    if (response.status === 401) {
      throw new GeostatsSyncError(
        "unauthorized",
        "Geostats rejected the token (401). Reconnect or paste a valid read-only token.",
        401,
      );
    }

    if (response.status === 403) {
      throw new GeostatsSyncError(
        "unauthorized",
        "This Geostats token does not have permission to read visited countries (403).",
        403,
      );
    }

    if (response.status !== 200) {
      throw new GeostatsSyncError(
        "http_error",
        `Geostats sync failed with HTTP ${response.status}.`,
        response.status,
      );
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      if (timedOut) {
        throw new GeostatsSyncError(
          "network_error",
          "Geostats response timed out. Check your connection and try again.",
        );
      }
      throw new GeostatsSyncError("invalid_payload", "Geostats returned invalid JSON.");
    }

    const payload = parseGeostatsPayload(body);
    return {
      status: "updated",
      revision: payload.revision,
      countries: payload.countries,
      ...(payload.visitDates && { visitDates: payload.visitDates }),
      generatedAt: payload.generatedAt,
    };
  } finally {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    if (signal) {
      signal.removeEventListener("abort", onCallerAbort);
    }
  }
}

export interface SyncGeostatsOptions {
  config: GeostatsSyncConfig;
  homeCountry?: string | null;
  mergeVisitedCountries: (codes: readonly string[], visitDates?: VisitDates) => Promise<GeostatsMergeSummary | string[]>;
  saveConfig: (config: GeostatsSyncConfig) => Promise<void>;
  fetchImpl?: typeof fetch;
  now?: () => Date;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export async function syncGeostatsCountries({
  config,
  homeCountry,
  mergeVisitedCountries,
  saveConfig,
  fetchImpl = fetch,
  now = () => new Date(),
  signal,
  timeoutMs,
}: SyncGeostatsOptions): Promise<GeostatsSyncRunResult> {
  const checkedAt = now().toISOString();

  try {
    const fetchResult = await fetchGeostatsVisitedCountries({
      feedUrl: config.feedUrl,
      token: config.token,
      homeCountry,
      lastRevision: config.lastHomeCountry === homeCountry ? config.lastRevision : null,
      fetchImpl,
      signal,
      timeoutMs,
    });

    if (fetchResult.status === "not_modified") {
      const nextConfig: GeostatsSyncConfig = {
        ...config,
        lastCheckedAt: checkedAt,
        lastError: null,
      };
      // Avoid writing to storage on unchanged 304 checks unless clearing a previously saved error.
      if (config.lastError !== null) {
        await saveConfig(nextConfig);
      }
      return {
        status: "not_modified",
        addedCodes: [],
        config: nextConfig,
      };
    }

    const merged = fetchResult.visitDates
      ? await mergeVisitedCountries(fetchResult.countries, fetchResult.visitDates)
      : await mergeVisitedCountries(fetchResult.countries);
    const addedCodes = Array.isArray(merged) ? merged : merged.addedCodes;
    const nextConfig: GeostatsSyncConfig = {
      ...config,
      lastRevision: fetchResult.revision,
      ...(homeCountry !== undefined && { lastHomeCountry: homeCountry }),
      lastCheckedAt: checkedAt,
      lastSyncedAt: checkedAt,
      lastAddedCount: addedCodes.length,
      lastError: null,
    };
    await saveConfig(nextConfig);

    return {
      status: "updated",
      addedCodes,
      ...(!Array.isArray(merged) && merged.addedVisitDates > 0 && { addedVisitDates: merged.addedVisitDates }),
      config: nextConfig,
    };
  } catch (error) {
    const syncError =
      error instanceof GeostatsSyncError
        ? error
        : new GeostatsSyncError(
            "storage_error",
            error instanceof Error ? error.message : "Geostats sync failed.",
          );

    const nextConfig: GeostatsSyncConfig = {
      ...config,
      lastCheckedAt: checkedAt,
      lastError: syncError.message,
    };

    try {
      await saveConfig(nextConfig);
    } catch {
      // Keep the original sync error if persisting metadata also fails.
    }

    return {
      status: "error",
      addedCodes: [],
      error: syncError.message,
      errorCode: syncError.code,
      config: nextConfig,
    };
  }
}
