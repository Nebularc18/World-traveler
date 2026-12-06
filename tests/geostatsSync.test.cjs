const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");

const geostatsSync = loadTypeScript(require.resolve("../utils/geostatsSync.ts"));
const travelBackup = loadTypeScript(require.resolve("../utils/travelBackup.ts"));

function createStorageModule(t, initialValue = null) {
  let value = initialValue;
  const asyncStorage = {
    getItem: t.mock.fn(async () => value),
    setItem: t.mock.fn(async (_key, nextValue) => {
      value = nextValue;
    }),
    removeItem: t.mock.fn(async () => {
      value = null;
    }),
  };
  const storage = loadTypeScript(require.resolve("../storage/geostatsSyncStorage.ts"), {
    "@react-native-async-storage/async-storage": asyncStorage,
  });
  return { ...storage, asyncStorage, storedValue: () => value };
}

function makeResponse(status, body, headers = {}) {
  const normalizedHeaders = new Map(
    Object.entries(headers).map(([key, val]) => [key.toLowerCase(), val]),
  );
  return {
    status,
    headers: {
      get: (name) => normalizedHeaders.get(name.toLowerCase()) ?? null,
    },
    json: async () => {
      if (typeof body === "function") {
        return body();
      }
      return body;
    },
  };
}

test("append-only merge marks unmarked and wishlisted countries visited without removing other statuses", () => {
  const current = {
    DE: "visited",
    NO: "wishlisted",
    IS: "wishlisted",
    JP: "visited",
  };

  const { nextStatuses, addedCodes } = geostatsSync.mergeGeostatsVisitedCountries(current, [
    "DE",
    "NO",
    "no",
    "SE",
    "dk",
    "SE",
    "ZZ",
    "AQ",
    "INVALID",
  ]);

  assert.deepEqual(addedCodes, ["NO", "SE", "DK", "AQ"]);
  assert.deepEqual(nextStatuses, {
    DE: "visited",
    NO: "visited",
    IS: "wishlisted",
    JP: "visited",
    SE: "visited",
    DK: "visited",
    AQ: "visited",
  });
  // Original object must not be mutated.
  assert.deepEqual(current, {
    DE: "visited",
    NO: "wishlisted",
    IS: "wishlisted",
    JP: "visited",
  });
});

test("append-only merge returns the same status map reference when nothing new is added", () => {
  const current = {
    DE: "visited",
    NO: "wishlisted",
  };

  const { nextStatuses, addedCodes } = geostatsSync.mergeGeostatsVisitedCountries(current, [
    "DE",
    "XX",
  ]);

  assert.deepEqual(addedCodes, []);
  assert.strictEqual(nextStatuses, current);
});

test("304 Not Modified sends conditional headers/query and performs no storage writes when healthy", async (t) => {
  const mergeVisitedCountries = t.mock.fn(async () => []);
  const savedConfigs = [];
  const fetchCalls = [];
  const fetchImpl = async (url, init) => {
    fetchCalls.push({ url, init });
    return makeResponse(304, null, { ETag: '"wt-v1-0123456789abcdef"' });
  };

  const initialConfig = {
    feedUrl: "https://geostats.example.com/integrations/world-traveler/visited-countries",
    token: "wt_read_secret_token",
    lastRevision: "wt-v1-0123456789abcdef",
    lastCheckedAt: "2026-12-01T00:00:00.000Z",
    lastSyncedAt: "2026-12-01T00:00:00.000Z",
    lastAddedCount: 2,
    lastError: null,
  };

  const result = await geostatsSync.syncGeostatsCountries({
    config: initialConfig,
    mergeVisitedCountries,
    saveConfig: async (next) => {
      savedConfigs.push(next);
    },
    fetchImpl,
    now: () => new Date("2026-12-05T00:20:00.000Z"),
  });

  assert.equal(fetchCalls.length, 1);
  assert.equal(
    fetchCalls[0].url,
    "https://geostats.example.com/integrations/world-traveler/visited-countries?sinceRevision=wt-v1-0123456789abcdef",
  );
  assert.equal(fetchCalls[0].init.headers.Authorization, "Bearer wt_read_secret_token");
  assert.equal(fetchCalls[0].init.headers["If-None-Match"], '"wt-v1-0123456789abcdef"');

  assert.equal(mergeVisitedCountries.mock.callCount(), 0);
  assert.equal(result.status, "not_modified");
  assert.deepEqual(result.addedCodes, []);
  assert.equal(savedConfigs.length, 0);
  assert.deepEqual(result.config, {
    ...initialConfig,
    lastCheckedAt: "2026-12-05T00:20:00.000Z",
    lastError: null,
  });

  // When recovering from a previously saved error, 304 persists the cleared error once.
  const recoveryResult = await geostatsSync.syncGeostatsCountries({
    config: { ...initialConfig, lastError: "Old transient error" },
    mergeVisitedCountries,
    saveConfig: async (next) => {
      savedConfigs.push(next);
    },
    fetchImpl,
    now: () => new Date("2026-12-05T00:21:00.000Z"),
  });
  assert.equal(recoveryResult.status, "not_modified");
  assert.equal(savedConfigs.length, 1);
  assert.equal(savedConfigs[0].lastError, null);
});

test("stalled Geostats requests time out and abort the underlying fetch", async () => {
  let aborted = false;
  const fetchImpl = (_url, init) =>
    new Promise((_resolve, reject) => {
      init.signal.addEventListener("abort", () => {
        aborted = true;
        reject(new Error("Aborted"));
      });
    });

  const initialConfig = geostatsSync.createGeostatsSyncConfig(
    "https://geostats.example.com/integrations/world-traveler/visited-countries",
    "wt_read_secret_token",
  );

  const result = await geostatsSync.syncGeostatsCountries({
    config: initialConfig,
    mergeVisitedCountries: async () => [],
    saveConfig: async () => undefined,
    fetchImpl,
    timeoutMs: 25,
    now: () => new Date("2026-12-05T00:22:00.000Z"),
  });

  assert.equal(aborted, true);
  assert.equal(result.status, "error");
  assert.equal(result.errorCode, "network_error");
  assert.match(result.error, /timed out/i);
});

test("200 OK merges unmarked and wishlisted countries as visited and updates lastRevision after merge succeeds", async () => {
  let statuses = { DE: "visited", NO: "wishlisted", IS: "wishlisted" };
  const savedConfigs = [];
  const fetchImpl = async () =>
    makeResponse(
      200,
      {
        format: "geostats-world-traveler",
        version: 1,
        revision: "wt-v1-fedcba9876543210",
        countries: ["DE", "DK", "NO", "SE", "XX"],
        generatedAt: "2026-12-05T00:20:00.000Z",
      },
      { ETag: '"wt-v1-fedcba9876543210"' },
    );

  const initialConfig = geostatsSync.createGeostatsSyncConfig(
    "https://geostats.example.com/integrations/world-traveler/visited-countries",
    "wt_read_secret_token",
  );

  const result = await geostatsSync.syncGeostatsCountries({
    config: initialConfig,
    mergeVisitedCountries: async (codes) => {
      const merged = geostatsSync.mergeGeostatsVisitedCountries(statuses, codes);
      statuses = merged.nextStatuses;
      return merged.addedCodes;
    },
    saveConfig: async (next) => {
      savedConfigs.push(next);
    },
    fetchImpl,
    now: () => new Date("2026-12-05T00:25:00.000Z"),
  });

  assert.equal(result.status, "updated");
  assert.deepEqual(result.addedCodes, ["DK", "NO", "SE"]);
  assert.deepEqual(statuses, {
    DE: "visited",
    NO: "visited",
    IS: "wishlisted",
    DK: "visited",
    SE: "visited",
  });
  assert.equal(savedConfigs.length, 1);
  assert.deepEqual(savedConfigs[0], {
    ...initialConfig,
    lastRevision: "wt-v1-fedcba9876543210",
    lastCheckedAt: "2026-12-05T00:25:00.000Z",
    lastSyncedAt: "2026-12-05T00:25:00.000Z",
    lastAddedCount: 3,
    lastError: null,
  });
});

test("200 OK keeps previous lastRevision if status merge fails", async () => {
  const savedConfigs = [];
  const initialConfig = {
    ...geostatsSync.createGeostatsSyncConfig(
      "https://geostats.example.com/integrations/world-traveler/visited-countries",
      "wt_read_secret_token",
    ),
    lastRevision: "wt-v1-oldrev0000000000",
  };

  const result = await geostatsSync.syncGeostatsCountries({
    config: initialConfig,
    mergeVisitedCountries: async () => {
      throw new Error("Disk write failed");
    },
    saveConfig: async (next) => {
      savedConfigs.push(next);
    },
    fetchImpl: async () =>
      makeResponse(200, {
        format: "geostats-world-traveler",
        version: 1,
        revision: "wt-v1-newrev1111111111",
        countries: ["SE"],
      }),
    now: () => new Date("2026-12-05T00:26:00.000Z"),
  });

  assert.equal(result.status, "error");
  assert.equal(result.errorCode, "storage_error");
  assert.equal(savedConfigs[0].lastRevision, "wt-v1-oldrev0000000000");
  assert.equal(savedConfigs[0].lastError, "Disk write failed");
});

test("401 unauthorized records auth error without modifying statuses or lastRevision", async (t) => {
  const mergeVisitedCountries = t.mock.fn(async () => []);
  const savedConfigs = [];
  const initialConfig = {
    ...geostatsSync.createGeostatsSyncConfig(
      "https://geostats.example.com/integrations/world-traveler/visited-countries",
      "revoked_token",
    ),
    lastRevision: "wt-v1-existingrevision",
  };

  const result = await geostatsSync.syncGeostatsCountries({
    config: initialConfig,
    mergeVisitedCountries,
    saveConfig: async (next) => {
      savedConfigs.push(next);
    },
    fetchImpl: async () => makeResponse(401, { error: "Unauthorized" }),
    now: () => new Date("2026-12-05T00:30:00.000Z"),
  });

  assert.equal(mergeVisitedCountries.mock.callCount(), 0);
  assert.equal(result.status, "error");
  assert.equal(result.errorCode, "unauthorized");
  assert.match(result.error, /401/);
  assert.equal(savedConfigs.length, 1);
  assert.equal(savedConfigs[0].lastRevision, "wt-v1-existingrevision");
  assert.equal(savedConfigs[0].lastCheckedAt, "2026-12-05T00:30:00.000Z");
  assert.equal(savedConfigs[0].lastError, result.error);
});

test("invalid payloads are rejected without modifying statuses or lastRevision", async (t) => {
  const invalidPayloads = [
    null,
    "not an object",
    { format: "other-app", version: 1, revision: "wt-v1-abc", countries: ["DE"] },
    { format: "geostats-world-traveler", version: 2, revision: "wt-v1-abc", countries: ["DE"] },
    { format: "geostats-world-traveler", version: 1, revision: "", countries: ["DE"] },
    { format: "geostats-world-traveler", version: 1, revision: "wt-v1-abc", countries: "DE" },
    { format: "geostats-world-traveler", version: 1, revision: "wt-v1-abc", countries: [123] },
    () => {
      throw new SyntaxError("Unexpected token");
    },
  ];

  const initialConfig = {
    ...geostatsSync.createGeostatsSyncConfig(
      "https://geostats.example.com/integrations/world-traveler/visited-countries",
      "valid_token",
    ),
    lastRevision: "wt-v1-previous",
  };

  for (const payload of invalidPayloads) {
    const mergeVisitedCountries = t.mock.fn(async () => []);
    const savedConfigs = [];
    const result = await geostatsSync.syncGeostatsCountries({
      config: initialConfig,
      mergeVisitedCountries,
      saveConfig: async (next) => {
        savedConfigs.push(next);
      },
      fetchImpl: async () => makeResponse(200, payload),
      now: () => new Date("2026-12-05T00:35:00.000Z"),
    });

    assert.equal(mergeVisitedCountries.mock.callCount(), 0);
    assert.equal(result.status, "error");
    assert.equal(result.errorCode, "invalid_payload");
    assert.equal(savedConfigs[0].lastRevision, "wt-v1-previous");
  }
});

test("URL validation, deep link parsing, and storage round-trip require HTTPS for remote feeds and stay separate from backups", async (t) => {
  assert.equal(
    geostatsSync.validateGeostatsFeedUrl("  https://geostats.example.com/feed  "),
    "https://geostats.example.com/feed",
  );
  assert.equal(
    geostatsSync.validateGeostatsFeedUrl("http://localhost:3000/integrations/world-traveler/visited-countries"),
    "http://localhost:3000/integrations/world-traveler/visited-countries",
  );
  assert.equal(
    geostatsSync.validateGeostatsFeedUrl("http://127.0.0.1:3000/feed"),
    "http://127.0.0.1:3000/feed",
  );
  assert.equal(
    geostatsSync.validateGeostatsFeedUrl("http://[::1]:3000/feed"),
    "http://[::1]:3000/feed",
  );

  for (const badUrl of [
    "",
    "http://geostats.example.com/feed",
    "ftp://example.com/feed",
    "javascript:alert(1)",
    "not-a-url",
  ]) {
    assert.throws(() => geostatsSync.validateGeostatsFeedUrl(badUrl), geostatsSync.GeostatsSyncError);
  }

  const deepLink =
    "worldtraveler://sync/geostats?url=" +
    encodeURIComponent("https://geostats.example.com/integrations/world-traveler/visited-countries") +
    "&token=" +
    encodeURIComponent("wt_tok_123456");

  assert.deepEqual(geostatsSync.parseGeostatsDeepLink(deepLink), {
    feedUrl: "https://geostats.example.com/integrations/world-traveler/visited-countries",
    token: "wt_tok_123456",
  });
  assert.equal(geostatsSync.parseGeostatsDeepLink("worldtraveler://sync/geostats?url=ftp://bad&token=abc"), null);
  assert.equal(geostatsSync.parseGeostatsDeepLink("worldtraveler://other/path?url=https://a.com&token=abc"), null);

  const storage = createStorageModule(t);
  assert.equal(await storage.getStoredGeostatsSyncConfig(), null);

  const saved = {
    ...geostatsSync.createGeostatsSyncConfig(
      "https://geostats.example.com/integrations/world-traveler/visited-countries",
      "wt_tok_secret",
    ),
    lastRevision: "wt-v1-1122334455667788",
    lastCheckedAt: "2026-12-05T00:40:00.000Z",
    lastSyncedAt: "2026-12-05T00:40:00.000Z",
    lastAddedCount: 3,
  };
  await storage.saveStoredGeostatsSyncConfig(saved);
  assert.deepEqual(await storage.getStoredGeostatsSyncConfig(), saved);

  // Travel backup export only includes country statuses, never Geostats credentials.
  const backupJson = travelBackup.serializeTravelBackup({ SE: "visited" });
  assert.equal(backupJson.includes("wt_tok_secret"), false);
  assert.equal(backupJson.includes("geostats"), false);

  await storage.clearStoredGeostatsSyncConfig();
  assert.equal(await storage.getStoredGeostatsSyncConfig(), null);
});
