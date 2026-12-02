const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");

const { InvalidBackupError, parseTravelBackup, serializeTravelBackup } = loadTypeScript(
  require.resolve("../utils/travelBackup.ts"),
);

test("travel history and empty history round-trip through the versioned format", () => {
  const statuses = { FR: "visited", JP: "wishlisted" };
  const exported = serializeTravelBackup(statuses);
  assert.deepEqual(JSON.parse(exported), { format: "world-traveler", version: 1, statuses });
  assert.deepEqual(parseTravelBackup(exported), statuses);
  assert.deepEqual(parseTravelBackup(serializeTravelBackup({})), {});
});

test("malformed backups, unsupported versions, and invalid statuses are rejected", () => {
  const backup = { format: "world-traveler", version: 1, statuses: { FR: "visited" } };
  for (const value of [
    "not JSON",
    "{}",
    JSON.stringify({ ...backup, version: 2 }),
    JSON.stringify({ ...backup, statuses: [] }),
    JSON.stringify({ ...backup, statuses: { ZZ: "visited" } }),
    JSON.stringify({ ...backup, statuses: { FR: "unmarked" } }),
  ]) {
    assert.throws(() => parseTravelBackup(value), InvalidBackupError);
  }
});
