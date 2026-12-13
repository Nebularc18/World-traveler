const assert = require("node:assert/strict");
const test = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");
const { passportStamps, nextMilestone, parseGoal, collections, collectionProgress } = loadTypeScript(
  require.resolve("../utils/passport.ts"),
);
const { countriesByCode } = loadTypeScript(require.resolve("../data/countries.ts"));

const statuses = { JP: "visited", GR: "lived", PE: "visited", IS: "transited", DK: "wishlisted" };
const dates = { JP: ["2019", "2024-01-02", "2024-02-20"], GR: ["2024"], IS: ["2024"], DK: ["2024"], US: ["2024"] };

test("passport includes undated visits last and omits layovers, wishlist and stale dates", () => {
  const stamps = passportStamps(statuses, dates, null);
  assert.deepEqual(
    stamps.map((s) => s.country.code),
    ["JP", "GR", "PE"],
  );
  assert.equal(stamps[0].dates.length, 3);
  assert.deepEqual(stamps[2].dates, []);
});

test("year stamps distinguish first visits from returns and preserve repeats", () => {
  const stamps = passportStamps(statuses, dates, 2024);
  assert.deepEqual(
    stamps.map((s) => [s.country.code, s.isReturn, s.dates.length]),
    [
      ["JP", true, 2],
      ["GR", false, 1],
    ],
  );
  assert.equal(passportStamps(statuses, dates, 2019)[0].isReturn, false);
  assert.deepEqual(passportStamps(statuses, dates, 2020), []);
});

test("milestones advance and personal goals respect the counted total", () => {
  assert.equal(nextMilestone(0, 192), 1);
  assert.equal(nextMilestone(10, 192), 25);
  assert.equal(nextMilestone(191, 192), 192);
  assert.equal(nextMilestone(192, 192), 192);
  for (const value of ["", "0", "193", "2.5", "-1", "5a"]) assert.equal(parseGoal(value, 192), null);
  assert.equal(parseGoal("192", 192), 192);
});

test("collections have valid unique destinations and promote saved places", () => {
  for (const { codes } of collections) {
    assert.equal(new Set(codes).size, codes.length);
    for (const code of codes) assert.ok(countriesByCode[code], code);
  }
  assert.deepEqual(collectionProgress(["GR", "JP", "IS", "NO", "DK"], statuses), {
    visited: ["GR", "JP"],
    saved: ["DK"],
    remaining: ["IS", "NO"],
    ordered: ["DK", "IS", "NO", "GR", "JP"],
  });
});

test("map status colors match on mobile and web and home takes precedence", () => {
  const { buildStatusFillColor } = loadTypeScript(require.resolve("../utils/mapFill.ts"));
  const colors = {
    unmarked: "#bbbbbb",
    visited: "#228833",
    lived: "#220088",
    transited: "#880022",
    wishlisted: "#995500",
    home: "#004499",
  };
  assert.equal(buildStatusFillColor({}, colors), colors.unmarked);
  const fill = buildStatusFillColor(statuses, colors, "JP");
  const { createExpression } = require("@maplibre/maplibre-gl-style-spec");
  const expression = createExpression(fill);
  assert.equal(expression.result, "success");
  for (const [code, status] of Object.entries({
    JP: "home",
    GR: "lived",
    PE: "visited",
    IS: "transited",
    DK: "wishlisted",
    NO: "unmarked",
  })) {
    assert.equal(expression.value.evaluate({}, { properties: { code } }), colors[status]);
  }
});
