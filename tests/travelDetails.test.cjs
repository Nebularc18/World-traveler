const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");

const { countries, countriesByCode } = loadTypeScript(require.resolve("../data/countries.ts"));
const { WORLD_MAP_GEOJSON } = loadTypeScript(require.resolve("../data/worldMap.ts"));
const { projectTerritoryCounts } = loadTypeScript(require.resolve("../utils/territoryCounting.ts"));
const { mergeGeostatsHistory, syncGeostatsCountries, createGeostatsSyncConfig } = loadTypeScript(
  require.resolve("../utils/geostatsSync.ts"),
);
const { parseStoredCountryStatuses, serializeCountryStatusSnapshot, updateCountryStatusSnapshot } = loadTypeScript(
  require.resolve("../storage/countryStatusData.ts"),
);
const { parseTravelBackupHistory, serializeTravelBackup } = loadTypeScript(require.resolve("../utils/travelBackup.ts"));

test("backups and status updates retain visit dates and counting preferences", () => {
  const history = {
    statuses: { XK: "visited", JP: "visited" },
    regionStatuses: {},
    visitDates: { JP: ["2019", "2024-02-29"] },
    ignoredVisitDates: { JP: ["2024-03-01"] },
    homeCountry: "SE",
    territoryParents: { XK: "RS" },
  };

  assert.deepEqual(parseTravelBackupHistory(serializeTravelBackup(history)), history);
  const parsed = parseStoredCountryStatuses(serializeCountryStatusSnapshot({ ...history, revisions: {} }));
  const next = updateCountryStatusSnapshot(parsed, (current) => ({ ...current, NO: "wishlisted" }));
  assert.deepEqual(next.visitDates, history.visitDates);
  assert.deepEqual(next.ignoredVisitDates, history.ignoredVisitDates);
  assert.deepEqual(next.territoryParents, history.territoryParents);
  assert.equal(next.homeCountry, "SE");
  const clearHome = updateCountryStatusSnapshot(next, (_a, _b, _c, snapshot) => ({ ...snapshot, homeCountry: null }));
  assert.equal(parseStoredCountryStatuses(serializeCountryStatusSnapshot(clearHome)).homeCountry, undefined);
});

test("Geostats imports new find days, deduplicates history and skips home and removed dates", () => {
  const history = {
    statuses: { DK: "visited" },
    regionStatuses: {},
    homeCountry: "SE",
    visitDates: { DK: ["2024-02-29"] },
    ignoredVisitDates: { DK: ["2024-03-01"] },
  };
  const incoming = {
    SE: ["2024-03-04"],
    DK: ["2024-02-29", "2024-03-01", "2024-04-04"],
    NO: ["2025-01-01"],
  };
  const first = mergeGeostatsHistory(history, [" se ", "DK", "NO"], incoming);
  assert.deepEqual(first.nextStatuses, { DK: "visited", NO: "visited" });
  assert.deepEqual(first.addedCodes, ["NO"]);
  assert.equal(first.addedVisitDates, 2);
  assert.deepEqual(first.visitDates, { DK: ["2024-02-29", "2024-04-04"], NO: ["2025-01-01"] });

  const next = mergeGeostatsHistory({ ...history, statuses: first.nextStatuses, visitDates: first.visitDates }, ["SE", "DK", "NO"], incoming);
  assert.equal(next.addedVisitDates, 0);
  assert.equal(next.visitDates, first.visitDates);
});

test("changing home country rechecks the full feed and requests the new date exclusion", async () => {
  const config = {
    ...createGeostatsSyncConfig("https://geostats.example/visited-countries", "gst_valid"),
    lastRevision: "old",
    lastHomeCountry: "NO",
  };
  const result = await syncGeostatsCountries({
    config,
    homeCountry: "SE",
    fetchImpl: async (url, options) => {
      const params = new URL(url).searchParams;
      assert.equal(params.get("includeVisitDates"), "1");
      assert.equal(params.get("excludeVisitDatesFor"), "SE");
      assert.equal(options.headers["If-None-Match"], undefined);
      return Response.json({
        format: "geostats-world-traveler",
        version: 1,
        revision: "new",
        countries: ["NO"],
        visitDates: { NO: ["2026-02-30", "2026-02-28", "2026-02-28"] },
      });
    },
    mergeVisitedCountries: async (codes, dates) => {
      assert.deepEqual(codes, ["NO"]);
      assert.deepEqual(dates, { NO: ["2026-02-28"] });
      return { addedCodes: ["NO"], addedVisitDates: 1 };
    },
    saveConfig: async () => {},
  });
  assert.equal(result.status, "updated");
  assert.equal(result.addedVisitDates, 1);
  assert.equal(result.config.lastHomeCountry, "SE");
});

test("territories have map geometry and a counting preference never double-counts a visit", () => {
  const mapCodes = new Set(WORLD_MAP_GEOJSON.features.map(({ properties }) => properties.code));
  assert.equal(mapCodes.size, countries.length);
  for (const code of ["GL", "PR", "GP", "HK", "TW", "XK", "CRM", "NCY", "SOL", "ABK", "OSS", "TRN"]) {
    assert.ok(countriesByCode[code] && mapCodes.has(code), code);
  }

  const statuses = { CRM: "visited", UA: "wishlisted", XK: "visited", RS: "visited" };
  const defaults = projectTerritoryCounts(countries, statuses, {});
  assert.equal(defaults.statuses.UA, "visited");
  assert.equal(defaults.statuses.XK, "visited");
  assert.equal(defaults.statuses.CRM, undefined);

  const changed = projectTerritoryCounts(countries, statuses, { CRM: "CRM", XK: "RS" });
  assert.equal(changed.statuses.CRM, "visited");
  assert.equal(changed.statuses.RS, "visited");
  assert.equal(changed.statuses.XK, undefined);
  assert.equal(changed.statuses.UA, "wishlisted");
  assert.equal(statuses.XK, "visited");
});
