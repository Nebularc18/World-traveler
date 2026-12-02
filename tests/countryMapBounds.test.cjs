const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");

const { getCountryMapBounds } = loadTypeScript(require.resolve("../utils/countryMapBounds.ts"));

function rectangle(west, south, east, north) {
  return [[[west, south], [west, north], [east, north], [east, south], [west, south]]];
}

test("country map focus fits the largest landmass instead of distant islands", () => {
  assert.deepEqual(getCountryMapBounds("FR", {
    type: "MultiPolygon",
    coordinates: [rectangle(-55, 2, -52, 5), rectangle(-5, 42, 8, 51)],
  }), [-5, 42, 8, 51]);
});

test("country map focus keeps dateline, polar, and microstate bounds usable", () => {
  assert.deepEqual(getCountryMapBounds("RU", {
    type: "Polygon",
    coordinates: rectangle(27, 41, 190, 86),
  }), [27, 41, 180, 85]);
  assert.deepEqual(getCountryMapBounds("VA", {
    type: "Polygon",
    coordinates: rectangle(12.43, 41.9, 12.44, 41.91),
  }), [12.43, 41.9, 12.44, 41.91]);
  assert.deepEqual(getCountryMapBounds("AQ", {
    type: "Polygon",
    coordinates: rectangle(-180, -90, 180, -62),
  }), [-90, -85, 0, -62]);
});
