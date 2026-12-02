const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");

const { countries } = loadTypeScript(require.resolve("../data/countries.ts"));
const { normalizeCountrySearch, rankCountrySearch } = loadTypeScript(require.resolve("../utils/countrySearch.ts"));

test("common names, punctuation, and country codes resolve to the expected country", () => {
  for (const [query, expected] of Object.entries({
    UK: "GB",
    "U.S.A.": "US",
    "Côte d’Ivoire": "CI",
    "Cote d'Ivoire": "CI",
    Turkey: "TR",
    Türkiye: "TR",
    JPN: "JP",
  })) {
    const exactMatches = countries.filter((country) => rankCountrySearch(country, normalizeCountrySearch(query)) === 0);
    assert.deepEqual(exactMatches.map(({ code }) => code), [expected], query);
  }
});
