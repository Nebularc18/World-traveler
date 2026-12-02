const assert = require("node:assert/strict");
const { test } = require("node:test");
const { IDBFactory } = require("fake-indexeddb");
const { loadTypeScript } = require("./loadTypeScript.cjs");

const storageFile = require.resolve("../storage/countryStatusStorage.web.ts");
const legacyKey = "world-traveler/country-statuses";
const { applyCountryStatus, revertCountryStatus } = loadTypeScript(
  require.resolve("../utils/countryStatusChange.ts"),
);

function setup(legacyValue) {
  const indexedDB = new IDBFactory();
  const legacyStorage = new Map([[legacyKey, legacyValue]]);
  const localStorage = {
    getItem: (key) => legacyStorage.get(key) ?? null,
    removeItem: (key) => legacyStorage.delete(key),
  };

  function openTab() {
    const window = Object.assign(new EventTarget(), { indexedDB, localStorage });
    return { ...loadTypeScript(storageFile, {}, { window }), window };
  }

  return { openTab, localStorage };
}

test("two browser tabs keep parallel country changes and refresh after a commit", { timeout: 5000 }, async (t) => {
  const { openTab, localStorage } = setup('{"DE":"visited"}');
  const first = openTab();
  const second = openTab();
  assert.deepEqual(await Promise.all([first.getStoredCountryStatuses(), second.getStoredCountryStatuses()]), [
    { DE: "visited" },
    { DE: "visited" },
  ]);
  assert.equal(localStorage.getItem(legacyKey), null);

  let unsubscribe;
  const notified = new Promise((resolve) => {
    unsubscribe = second.subscribeToStoredCountryStatuses(resolve);
  });
  t.after(() => unsubscribe());

  await Promise.all([
    first.updateStoredCountryStatuses((current) => ({ ...current, FR: "visited" })),
    second.updateStoredCountryStatuses((current) => ({ ...current, JP: "wishlisted" })),
    notified,
  ]);
  const expected = { DE: "visited", FR: "visited", JP: "wishlisted" };
  assert.deepEqual(await first.getStoredCountryStatuses(), expected);
  assert.deepEqual(await second.getStoredCountryStatuses(), expected);

  await second.updateStoredCountryStatuses(({ FR: _status, ...remaining }) => remaining);
  assert.deepEqual(await first.getStoredCountryStatuses(), { DE: "visited", JP: "wishlisted" });
});

test("a corrupt legacy save stays intact until a recovery transaction commits", async () => {
  const { openTab, localStorage } = setup("broken JSON");
  const tab = openTab();
  await assert.rejects(tab.getStoredCountryStatuses(), tab.CorruptCountryStatusesError);
  await assert.rejects(tab.updateStoredCountryStatuses(() => {
    throw new Error("Aborted restore");
  }, { recoverCorrupt: true }), /Aborted restore/);
  assert.equal(localStorage.getItem(legacyKey), "broken JSON");

  await tab.updateStoredCountryStatuses(() => ({ GB: "visited" }), { recoverCorrupt: true });
  assert.deepEqual(await openTab().getStoredCountryStatuses(), { GB: "visited" });
  assert.equal(localStorage.getItem(legacyKey), null);
});

test("undo restores the prior status while keeping changes from another tab", async () => {
  const { openTab } = setup('{"FR":"wishlisted"}');
  const first = openTab();
  const second = openTab();
  const saved = await first.updateStoredCountryStatuses((current) => applyCountryStatus(current, "FR", "unmarked"));
  const change = { code: "FR", previous: "wishlisted", status: "unmarked", revision: saved.revisions.FR };
  await second.updateStoredCountryStatuses((current) => applyCountryStatus(current, "JP", "visited"));

  const reverted = await first.updateStoredCountryStatuses(
    (current, revisions) => revertCountryStatus(current, change, revisions.FR),
  );
  assert.deepEqual(reverted.statuses, {
    FR: "wishlisted",
    JP: "visited",
  });
});

test("undo leaves newer edits intact even when another tab restores the same value", async () => {
  const { openTab } = setup(null);
  const first = openTab();
  const second = openTab();
  const saved = await first.updateStoredCountryStatuses((current) => applyCountryStatus(current, "FR", "visited"));
  const change = { code: "FR", previous: "unmarked", status: "visited", revision: saved.revisions.FR };
  await second.updateStoredCountryStatuses((current) => applyCountryStatus(current, change.code, "wishlisted"));
  await second.updateStoredCountryStatuses((current) => applyCountryStatus(current, change.code, "visited"));
  const reverted = await first.updateStoredCountryStatuses(
    (current, revisions) => revertCountryStatus(current, change, revisions.FR),
  );
  assert.deepEqual(reverted.statuses, { FR: "visited" });
  assert.notEqual(reverted.revisions.FR, change.revision);
});

test("restoring a backup invalidates an older Undo for the countries it includes", async () => {
  const { openTab } = setup(null);
  const first = openTab();
  const second = openTab();
  const saved = await first.updateStoredCountryStatuses((current) => applyCountryStatus(current, "FR", "visited"));
  const change = { code: "FR", previous: "unmarked", status: "visited", revision: saved.revisions.FR };
  await second.updateStoredCountryStatuses((current) => ({ ...current, FR: "visited" }), { refreshCodes: ["FR"] });
  const result = await first.updateStoredCountryStatuses(
    (current, revisions) => revertCountryStatus(current, change, revisions.FR),
  );
  assert.deepEqual(result.statuses, { FR: "visited" });
  assert.notEqual(result.revisions.FR, change.revision);
});
