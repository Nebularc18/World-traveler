const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");

const {
  InvalidBackupError,
  parseTravelBackup,
  parseTravelBackupHistory,
  serializeTravelBackup,
} = loadTypeScript(require.resolve("../utils/travelBackup.ts"));

test("travel history and empty history round-trip through the versioned format", () => {
  const statuses = { FR: "visited", JP: "wishlisted" };
  const exported = serializeTravelBackup(statuses);
  assert.deepEqual(JSON.parse(exported), { format: "world-traveler", version: 1, statuses });
  assert.deepEqual(parseTravelBackup(exported), statuses);
  assert.deepEqual(parseTravelBackupHistory(exported), { statuses, regionStatuses: {} });
  assert.deepEqual(parseTravelBackup(serializeTravelBackup({})), {});
});

test("travel history with visited regions exports as version 2 and round-trips cleanly", () => {
  const history = {
    statuses: { SE: "visited" },
    regionStatuses: { "SE-K": "visited", "SE-M": "visited" },
  };
  const exported = serializeTravelBackup(history);
  assert.deepEqual(JSON.parse(exported), {
    format: "world-traveler",
    version: 2,
    statuses: history.statuses,
    regionStatuses: history.regionStatuses,
  });
  assert.deepEqual(parseTravelBackupHistory(exported), history);
});

test("malformed backups, unsupported versions, and invalid statuses are rejected", () => {
  const backup = { format: "world-traveler", version: 1, statuses: { FR: "visited" } };
  for (const value of [
    "not JSON",
    "{}",
    JSON.stringify({ ...backup, version: 99 }),
    JSON.stringify({ ...backup, statuses: [] }),
    JSON.stringify({ ...backup, statuses: { ZZ: "visited" } }),
    JSON.stringify({ ...backup, statuses: { FR: "unmarked" } }),
    JSON.stringify({ format: "world-traveler", version: 2, statuses: { SE: "visited" }, regionStatuses: { "ZZ-99": "visited" } }),
  ]) {
    assert.throws(() => parseTravelBackupHistory(value), InvalidBackupError);
  }
});
