const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");

const { countries } = loadTypeScript(require.resolve("../data/countries.ts"));
const { getCountryDivisionLabel, getRegionsForCountry, regionsByCode } = loadTypeScript(
  require.resolve("../data/regions.ts"),
);
const { getCountryRegionsGeoJson, hasRegionPolygons } = loadTypeScript(
  require.resolve("../data/regionMap.ts"),
);
const {
  applyRegionStatusWithCountry,
  clearCountryRegionStatuses,
  countCountryRegions,
  extractCountryRegionStatuses,
  restoreCountryRegionStatuses,
} = loadTypeScript(require.resolve("../utils/regionStatusChange.ts"));
const { findMatchingRegionName, normalizeCountrySearch, rankCountrySearch } = loadTypeScript(
  require.resolve("../utils/countrySearch.ts"),
);
const { calculateTravelStats } = loadTypeScript(require.resolve("../utils/stats.ts"));
const { EMPTY_COUNTRY_STATUS_SNAPSHOT, updateCountryStatusSnapshot } = loadTypeScript(
  require.resolve("../storage/countryStatusData.ts"),
);
const { applyCountryStatus, revertCountryStatus } = loadTypeScript(
  require.resolve("../utils/countryStatusChange.ts"),
);

test("Sweden includes all 21 counties including Skåne and Blekinge with polygons", () => {
  const swedenRegions = getRegionsForCountry("SE");
  assert.equal(swedenRegions.length, 21);
  assert.deepEqual(getCountryDivisionLabel("SE"), { singular: "County", plural: "Counties" });
  assert.equal(regionsByCode["SE-M"]?.name, "Skåne");
  assert.equal(regionsByCode["SE-K"]?.name, "Blekinge");
  assert.equal(hasRegionPolygons("SE"), true);

  const geojson = getCountryRegionsGeoJson("SE");
  assert.ok(geojson);
  assert.equal(geojson.features.length, 21);
  assert.ok(geojson.features.some((feature) => feature.properties.code === "SE-M"));
  assert.ok(geojson.features.some((feature) => feature.properties.code === "SE-K"));
});

test("marking Skåne and Blekinge visited marks Sweden visited and updates stats", () => {
  const step1 = applyRegionStatusWithCountry({}, {}, "SE-M", "visited");
  const step2 = applyRegionStatusWithCountry(step1.statuses, step1.regionStatuses, "SE-K", "visited");

  assert.deepEqual(step2.statuses, { SE: "visited" });
  assert.deepEqual(step2.regionStatuses, { "SE-M": "visited", "SE-K": "visited" });
  assert.deepEqual(countCountryRegions(step2.regionStatuses, "SE"), {
    visited: 2,
    wishlisted: 0,
    total: 21,
  });

  const stats = calculateTravelStats(countries, step2.statuses, step2.regionStatuses);
  assert.equal(stats.visitedCount, 1);
  assert.equal(stats.visitedRegionCount, 2);
  assert.equal(stats.countriesWithVisitedRegions.length, 1);
  assert.equal(stats.countriesWithVisitedRegions[0].code, "SE");
  assert.equal(stats.countriesWithVisitedRegions[0].visitedCount, 2);
  assert.equal(stats.countriesWithVisitedRegions[0].totalRegions, 21);
  assert.equal(stats.countriesWithVisitedRegions[0].divisionPlural, "counties");
});

test("clearing and restoring country regions preserves other countries", () => {
  const initial = { "SE-M": "visited", "SE-K": "visited", "US-CA": "visited" };
  const extracted = extractCountryRegionStatuses(initial, "SE");
  assert.deepEqual(extracted, { "SE-M": "visited", "SE-K": "visited" });

  const cleared = clearCountryRegionStatuses(initial, "SE");
  assert.deepEqual(cleared, { "US-CA": "visited" });

  const restored = restoreCountryRegionStatuses(cleared, "SE", extracted);
  assert.deepEqual(restored, initial);
});

test("searching for Skåne or Blekinge resolves to Sweden", () => {
  for (const [query, expectedRegion] of [
    ["Skåne", "Skåne"],
    ["Skane", "Skåne"],
    ["Blekinge", "Blekinge"],
  ]) {
    const normalized = normalizeCountrySearch(query);
    assert.equal(findMatchingRegionName("SE", normalized), expectedRegion);
    assert.equal(rankCountrySearch({ code: "SE", code3: "SWE" }, normalized), 2);
  }
});

test("region-only writes bump parent country revision so stale Undo does not overwrite newer region choices", () => {
  const initial = updateCountryStatusSnapshot(EMPTY_COUNTRY_STATUS_SNAPSHOT, () => ({
    statuses: { SE: "visited" },
    regionStatuses: { "SE-M": "visited" },
  }));
  const cleared = updateCountryStatusSnapshot(initial, (current, _rev, currentRegions) => ({
    statuses: applyCountryStatus(current, "SE", "unmarked"),
    regionStatuses: clearCountryRegionStatuses(currentRegions, "SE"),
  }));
  const clearChange = {
    code: "SE",
    previous: "visited",
    status: "unmarked",
    revision: cleared.revisions.SE,
  };

  // Wishlist Blekinge while Sweden remains unmarked.
  const wishlistedBlekinge = updateCountryStatusSnapshot(cleared, (current, _rev, currentRegions) =>
    applyRegionStatusWithCountry(current, currentRegions, "SE-K", "wishlisted"),
  );
  assert.notEqual(wishlistedBlekinge.revisions.SE, clearChange.revision);
  assert.equal(
    revertCountryStatus(wishlistedBlekinge.statuses, clearChange, wishlistedBlekinge.revisions.SE),
    wishlistedBlekinge.statuses,
  );
});
