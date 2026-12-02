const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");

const storageFile = require.resolve("../storage/countryStatusStorage.ts");

function setup(t, value) {
  const asyncStorage = {
    getItem: t.mock.fn(async () => value),
    removeItem: t.mock.fn(async () => {
      value = null;
    }),
    setItem: t.mock.fn(async (_key, nextValue) => {
      value = nextValue;
    }),
  };
  const exports = loadTypeScript(storageFile, { "@react-native-async-storage/async-storage": asyncStorage });

  return { ...exports, asyncStorage, storedValue: () => value };
}

test("a failed read leaves existing history intact and can be retried", async (t) => {
  const original = '{"JP":"visited"}';
  const { getStoredCountryStatuses, asyncStorage, storedValue } = setup(t, original);
  const readError = new Error("Storage is temporarily unavailable");
  for (const options of [undefined, { discardCorrupt: true }]) {
    asyncStorage.getItem.mock.mockImplementationOnce(async () => {
      throw readError;
    });
    await assert.rejects(getStoredCountryStatuses(options), readError);
  }

  assert.equal(storedValue(), original);
  assert.equal(asyncStorage.removeItem.mock.callCount(), 0);
  assert.equal(asyncStorage.setItem.mock.callCount(), 0);
  assert.deepEqual(await getStoredCountryStatuses(), { JP: "visited" });
});

for (const value of ["broken JSON", "null", "[]", "123"]) {
  test(`corrupt history (${value}) stays intact until discard is confirmed`, async (t) => {
    const {
      CorruptCountryStatusesError,
      getStoredCountryStatuses,
      asyncStorage,
      storedValue,
    } = setup(t, value);

    await assert.rejects(getStoredCountryStatuses(), CorruptCountryStatusesError);
    await assert.rejects(getStoredCountryStatuses(), CorruptCountryStatusesError);
    assert.equal(storedValue(), value);
    assert.equal(asyncStorage.removeItem.mock.callCount(), 0);
    assert.equal(asyncStorage.setItem.mock.callCount(), 0);

    assert.deepEqual(await getStoredCountryStatuses({ discardCorrupt: true }), {});
    assert.deepEqual(asyncStorage.removeItem.mock.calls[0].arguments, [
      "world-traveler/country-statuses",
    ]);
    assert.equal(storedValue(), null);
    assert.deepEqual(await getStoredCountryStatuses(), {});
  });
}

test("a failed removal leaves corrupt history available for another recovery attempt", async (t) => {
  const value = "broken JSON";
  const {
    CorruptCountryStatusesError,
    getStoredCountryStatuses,
    asyncStorage,
    storedValue,
  } = setup(t, value);
  const removalError = new Error("Storage could not remove the record");
  asyncStorage.removeItem.mock.mockImplementationOnce(async () => {
    throw removalError;
  });

  await assert.rejects(getStoredCountryStatuses({ discardCorrupt: true }), removalError);
  assert.equal(storedValue(), value);
  await assert.rejects(getStoredCountryStatuses(), CorruptCountryStatusesError);
  assert.equal(asyncStorage.removeItem.mock.callCount(), 1);

  assert.deepEqual(await getStoredCountryStatuses({ discardCorrupt: true }), {});
  assert.equal(asyncStorage.removeItem.mock.callCount(), 2);
  assert.equal(storedValue(), null);
});

test("discard preserves valid history restored since the corrupt read", async (t) => {
  const { CorruptCountryStatusesError, getStoredCountryStatuses, asyncStorage } = setup(t, "null");
  await assert.rejects(getStoredCountryStatuses(), CorruptCountryStatusesError);

  await asyncStorage.setItem("world-traveler/country-statuses", '{"FR":"wishlisted"}');
  assert.deepEqual(await getStoredCountryStatuses({ discardCorrupt: true }), { FR: "wishlisted" });
  assert.equal(asyncStorage.removeItem.mock.callCount(), 0);
});

test("restoring damaged history keeps the original when the replacement fails", async (t) => {
  const original = "broken JSON";
  const { storedValue, updateStoredCountryStatuses, asyncStorage } = setup(t, original);
  asyncStorage.setItem.mock.mockImplementationOnce(async () => {
    throw new Error("Write failed");
  });

  const merge = (current) => ({ ...current, GB: "visited" });
  await assert.rejects(updateStoredCountryStatuses(merge, { recoverCorrupt: true }), /Write failed/);
  assert.equal(storedValue(), original);
  const snapshot = await updateStoredCountryStatuses(merge, { recoverCorrupt: true });
  assert.deepEqual(snapshot.statuses, { GB: "visited" });
  assert.deepEqual(JSON.parse(storedValue()), { GB: "visited", $revisions: snapshot.revisions });
});
