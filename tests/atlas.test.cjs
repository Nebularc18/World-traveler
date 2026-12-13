const { Buffer } = require("node:buffer");
const assert = require("node:assert/strict");
const test = require("node:test");
const { webcrypto } = require("node:crypto");
const { loadTypeScript } = require("./loadTypeScript.cjs");
const { entryError, daysUntil, initialAtlas, parseAtlas, mergeAtlas, ideasFor, personalInsights, distanceKm } =
  loadTypeScript(require.resolve("../utils/atlas.ts"));
const { countries } = loadTypeScript(require.resolve("../data/countries.ts"));
const entry = {
  id: "test-1",
  kind: "journal",
  title: "A spring trip",
  codes: ["SE", "DK"],
  note: "Øresund 🌤",
  start: "2023-04-04",
  end: "2023-04-06",
  photos: ["data:image/jpeg;base64,/9j/AAAA"],
  tasks: [{ title: "Train tickets", done: true }],
};
const atlas = { ...initialAtlas, entries: [entry], goal: 25 };
test("trip validation, leap days and calendar countdowns", () => {
  assert.equal(daysUntil("2024-03-01", "2024-02-28"), 2);
  assert.equal(daysUntil("2024-01-01", "2024-01-03"), -2);
  assert.equal(entryError(entry), "");
  // A device clock or time zone change must not lock users out of their library.
  assert.doesNotThrow(() => parseAtlas({ ...atlas, entries: [{ ...entry, start: "2999-10-10", end: "" }] }));
  for (const bad of [
    { start: "2023-02-29" },
    { end: "2022-01-01" },
    { title: "   " },
    { codes: ["XX"] },
    { codes: ["SE", "SE"] },
    { photos: ["https://remote"] },
    { start: "2999-10-10", end: "" },
  ])
    assert.ok(entryError({ ...entry, ...bad }));
  assert.equal(entryError({ ...entry, kind: "plan", start: "2999-10-10", end: "" }), "");
  assert.equal(entryError({ ...entry, kind: "list", start: "", end: "" }), "");
});
test("restoring a library validates settings, preserves unrelated entries and is idempotent", () => {
  assert.deepEqual(parseAtlas(JSON.parse(JSON.stringify(atlas))), atlas);
  for (const invalid of [
    { entries: [entry, entry] },
    { goal: -1 },
    { palette: "__proto__" },
    { haptics: "false" },
    { entries: [{ ...entry, tasks: [null] }] },
  ])
    assert.throws(() => parseAtlas({ ...atlas, ...invalid }));
  const current = {
    ...atlas,
    entries: [
      { ...entry, id: "local" },
      { ...entry, title: "old" },
    ],
  };
  const merged = mergeAtlas(current, atlas);
  assert.equal(merged.entries.length, 2);
  assert.equal(merged.entries[0].title, entry.title);
  assert.deepEqual(mergeAtlas(merged, atlas), merged);
});
test("suggestions exclude tracked and planned destinations, and use the user's lists", () => {
  const suggestions = ideasFor({ IS: "wishlisted", SE: "lived", FR: "transited" }, [
    { ...entry, kind: "plan", codes: ["DK"] },
    { ...entry, kind: "list", title: "Hiking", codes: ["IS", "CA"] },
  ]);
  assert.ok(suggestions.every((x) => !["IS", "SE", "FR", "DK"].includes(x.country.code)));
  assert.match(suggestions.find((x) => x.country.code === "CA").reason, /Hiking/);
});
test("recaps count first visits, years and repeat visits without fabricating route legs", () => {
  const statuses = { JP: "visited", NO: "visited", SE: "lived", US: "transited" };
  const dates = { JP: ["2021", "2023-01-01"], SE: ["2022", "2023-01-03"], NO: ["2023-02-02"], US: ["2023-03-02"] };
  const r = personalInsights(statuses, dates, 2023);
  assert.equal(r.visits, 3);
  assert.equal(r.first, 1);
  assert.equal(r.streak, 3);
  assert.equal(r.legs, 2);
  assert.equal(r.km, Math.round(distanceKm("JP", "SE") + distanceKm("SE", "NO")));
  assert.equal(personalInsights(statuses, { ...dates, NO: ["2023-01-03"] }).legs, 0);
  assert.equal(personalInsights(statuses, dates, 2021).km, 0);
});
test("each tracked destination has a globe shape", () => {
  const shapes = require("../data/globe.json");
  for (const country of countries) assert.ok(shapes[country.code]?.length, country.code);
});
test("encrypted archives round-trip with a separate recovery key and reject alterations", async () => {
  const subtle = webcrypto.subtle;
  const keyBytes = webcrypto.getRandomValues(new Uint8Array(32));
  const key = Buffer.from(keyBytes).toString("hex");
  const mock = {
    AESEncryptionKey: {
      import: async (hex) =>
        subtle.importKey("raw", Buffer.from(hex, "hex"), "AES-GCM", false, ["encrypt", "decrypt"]),
    },
    AESSealedData: {
      fromCombined: (data) => {
        assert.ok(data instanceof Uint8Array);
        return Buffer.from(data);
      },
    },
    aesEncryptAsync: async (bytes, key) => {
      const iv = webcrypto.getRandomValues(new Uint8Array(12));
      const encrypted = await subtle.encrypt({ name: "AES-GCM", iv }, key, bytes);
      return { combined: () => Buffer.concat([iv, Buffer.from(encrypted)]).toString("base64") };
    },
    aesDecryptAsync: async (data, key) =>
      new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv: data.subarray(0, 12) }, key, data.subarray(12))),
  };
  const { encryptArchive, decryptArchive } = loadTypeScript(require.resolve("../storage/archives.ts"), {
    "expo-crypto": mock,
    "./atlasFiles": { readKey: async () => key },
  });
  const history = { statuses: { SE: "lived" }, regionStatuses: {}, visitDates: { SE: ["2023"] } };
  const file = await encryptArchive(history, atlas);
  assert.ok(!file.includes(entry.title));
  assert.notEqual(await encryptArchive(history, atlas), file);
  const result = await decryptArchive(file, key);
  assert.deepEqual(result.history, history);
  assert.deepEqual(result.atlas, atlas);
  await assert.rejects(decryptArchive(file, "1".repeat(64)));
  const damaged = JSON.parse(file);
  damaged.data = damaged.data.slice(0, 50) + (damaged.data[50] === "x" ? "y" : "x") + damaged.data.slice(51);
  await assert.rejects(decryptArchive(JSON.stringify(damaged)));
});
