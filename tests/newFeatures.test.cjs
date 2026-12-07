const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");

const { countries } = loadTypeScript(require.resolve("../data/countries.ts"));
const { WORLD_MAP_GEOJSON } = loadTypeScript(require.resolve("../data/worldMap.ts"));
const { getCountryFlag, isVisitedStatus } = loadTypeScript(require.resolve("../utils/countryHelpers.ts"));
const { getGeometryLabelPoint, isPointInPolygonRings } = loadTypeScript(
  require.resolve("../utils/countryMapBounds.ts"),
);
const { mergeGeostatsHistory } = loadTypeScript(require.resolve("../utils/geostatsSync.ts"));
const { applyRegionStatusWithCountry } = loadTypeScript(require.resolve("../utils/regionStatusChange.ts"));
const { calculateTravelStats, formatAreaKm2 } = loadTypeScript(require.resolve("../utils/stats.ts"));
const { projectTerritoryCounts } = loadTypeScript(require.resolve("../utils/territoryCounting.ts"));
const {
  InvalidBackupError,
  MAX_BACKUP_BYTES,
  parseTravelBackupHistory,
  serializeTravelBackup,
} = loadTypeScript(require.resolve("../utils/travelBackup.ts"));
const {
  calculateVisitTimeline,
  getVisitYears,
  statusesAsOfYear,
} = loadTypeScript(require.resolve("../utils/visitTimeline.ts"));
const {
  parseStoredCountryStatuses,
  serializeCountryStatusSnapshot,
  updateCountryStatusSnapshot,
} = loadTypeScript(require.resolve("../storage/countryStatusData.ts"));

test("lived and transited statuses round-trip through storage and backups", () => {
  const history = {
    statuses: { SE: "lived", JP: "visited", QA: "transited", IS: "wishlisted" },
    regionStatuses: {},
    notes: { JP: "Return for Hokkaido in winter" },
  };
  const exported = serializeTravelBackup(history);
  assert.equal(JSON.parse(exported).version, 3);
  assert.deepEqual(parseTravelBackupHistory(exported), history);

  const stored = parseStoredCountryStatuses(serializeCountryStatusSnapshot({ ...history, revisions: {} }));
  assert.deepEqual(stored.statuses, history.statuses);
  assert.deepEqual(stored.notes, history.notes);

  const next = updateCountryStatusSnapshot(stored, (_a, _b, _c, snapshot) => ({
    ...snapshot,
    notes: { ...snapshot.notes, SE: "Home base" },
  }));
  assert.equal(next.notes.SE, "Home base");
  assert.ok(next.revisions.SE);

  assert.throws(
    () => parseTravelBackupHistory(JSON.stringify({
      format: "world-traveler",
      version: 3,
      statuses: {},
      notes: { ZZ: "Invalid country" },
    })),
    InvalidBackupError,
  );
});

test("lived counts as visited and transited stays separate in stats, sync, regions, and territories", () => {
  const statuses = { SE: "lived", JP: "visited", QA: "transited", IS: "wishlisted" };
  const stats = calculateTravelStats(countries, statuses);
  assert.equal(stats.visitedCount, 2);
  assert.equal(stats.livedCount, 1);
  assert.equal(stats.transitedCount, 1);
  assert.equal(stats.wishlistedCount, 1);
  assert.ok(stats.totalAreaKm2 > 100_000_000);
  assert.ok(stats.visitedAreaKm2 > 0);
  assert.ok(stats.visitedAreaPercentage > 0 && stats.visitedAreaPercentage < 100);
  assert.equal(formatAreaKm2(14_200_000), "14.2M km²");
  assert.equal(formatAreaKm2(450_295), "450k km²");
  assert.equal(isVisitedStatus("lived"), true);
  assert.equal(isVisitedStatus("transited"), false);

  const synced = mergeGeostatsHistory(
    { statuses: { SE: "lived", QA: "transited" }, regionStatuses: {} },
    ["SE", "QA"],
    { SE: ["2024-05-01"], QA: ["2025-01-01"] },
  );
  assert.equal(synced.nextStatuses.SE, "lived");
  assert.equal(synced.nextStatuses.QA, "visited");
  assert.deepEqual(synced.visitDates.SE, ["2024-05-01"]);

  const regionUpdated = applyRegionStatusWithCountry({ SE: "lived" }, {}, "SE-M", "visited");
  assert.equal(regionUpdated.statuses.SE, "lived");

  const projected = projectTerritoryCounts(countries, { CRM: "lived", UA: "visited" }, {});
  assert.equal(projected.statuses.UA, "lived");
});

test("visit timeline computes yearly summaries, chronological visits, and map year filter", () => {
  const statuses = { SE: "lived", JP: "visited", FR: "visited", QA: "transited" };
  const visitDates = {
    SE: ["2018"],
    JP: ["2019-04-10", "2024-11-02"],
    FR: ["2024-06-15"],
    QA: ["2025-01-01"],
  };

  assert.deepEqual(getVisitYears(visitDates), [2018, 2019, 2024, 2025]);
  assert.deepEqual(getVisitYears(visitDates, statuses), [2018, 2019, 2024]);
  assert.deepEqual(statusesAsOfYear(statuses, visitDates, 2019), { SE: "lived", JP: "visited" });
  assert.deepEqual(statusesAsOfYear(statuses, visitDates, 2025), { SE: "lived", JP: "visited", FR: "visited" });

  const timeline = calculateVisitTimeline(countries, statuses, visitDates);
  assert.equal(timeline.totalDatedVisits, 4);
  assert.deepEqual(
    timeline.years.map((item) => ({
      year: item.year,
      totalVisits: item.totalVisits,
      newCountries: item.newCountries,
    })),
    [
      { year: 2024, totalVisits: 2, newCountries: ["FR"] },
      { year: 2019, totalVisits: 1, newCountries: ["JP"] },
      { year: 2018, totalVisits: 1, newCountries: ["SE"] },
    ],
  );
  assert.equal(timeline.recentVisits[0].code, "JP");
  assert.equal(timeline.recentVisits[0].isFirstVisit, false);
  assert.equal(timeline.mostVisited.length, 1);
  assert.equal(timeline.mostVisited[0].code, "JP");
  assert.equal(timeline.mostVisited[0].visitCount, 2);
});

test("flags, land area, and label points work across the full country dataset", () => {
  assert.equal(getCountryFlag("SE"), "🇸🇪");
  assert.equal(getCountryFlag("JP"), "🇯🇵");
  assert.equal(getCountryFlag("CRM"), "");

  for (const country of countries) {
    assert.ok(typeof country.area === "number" && country.area > 0, `Missing area for ${country.code}`);
  }

  for (const feature of WORLD_MAP_GEOJSON.features) {
    const point = getGeometryLabelPoint(feature.properties.code, feature.geometry);
    assert.ok(point && Number.isFinite(point[0]) && Number.isFinite(point[1]), `Missing label point for ${feature.properties.code}`);
  }

  // Concave country (Croatia) must place its label inside Croatia, not inside Bosnia and Herzegovina.
  const croatia = WORLD_MAP_GEOJSON.features.find((feature) => feature.properties.code === "HR");
  const croatiaPoint = getGeometryLabelPoint("HR", croatia.geometry);
  const croatiaPolygons =
    croatia.geometry.type === "Polygon" ? [croatia.geometry.coordinates] : croatia.geometry.coordinates;
  assert.ok(
    croatiaPolygons.some((polygon) => isPointInPolygonRings(croatiaPoint[0], croatiaPoint[1], polygon)),
    `Expected Croatia label point ${croatiaPoint} to sit inside Croatia`,
  );

  // Geographic area stays invariant to disputed-territory counting preferences and does not double-count.
  const crimeaDefault = calculateTravelStats(countries, { CRM: "visited" }, {}, {});
  const crimeaSeparate = calculateTravelStats(countries, { CRM: "visited" }, {}, { CRM: "CRM" });
  assert.equal(crimeaDefault.totalAreaKm2, crimeaSeparate.totalAreaKm2);
  assert.equal(crimeaDefault.visitedAreaKm2, 27000);
  assert.equal(crimeaSeparate.visitedAreaKm2, 27000);
  const crimeaAndUkraine = calculateTravelStats(countries, { CRM: "visited", UA: "visited" }, {}, { CRM: "CRM" });
  const ukraineOnly = calculateTravelStats(countries, { UA: "visited" }, {}, {});
  assert.equal(crimeaAndUkraine.visitedAreaKm2, ukraineOnly.visitedAreaKm2);

  // Large multi-byte notes export fits within MAX_BACKUP_BYTES so backups can always be restored.
  const maxNotes = Object.fromEntries(
    countries.slice(0, 120).map((country) => [country.code, "旅".repeat(2000)]),
  );
  const exportedLarge = serializeTravelBackup({ statuses: {}, regionStatuses: {}, notes: maxNotes });
  assert.ok(new TextEncoder().encode(exportedLarge).byteLength <= MAX_BACKUP_BYTES);
  assert.deepEqual(parseTravelBackupHistory(exportedLarge).notes, maxNotes);
});
