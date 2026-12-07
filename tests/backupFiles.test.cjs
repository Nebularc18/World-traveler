const assert = require("node:assert/strict");
const { test } = require("node:test");
const { loadTypeScript } = require("./loadTypeScript.cjs");

function setup(t, asset, fileSize) {
  const getDocumentAsync = t.mock.fn(async () => ({ canceled: false, assets: [asset] }));
  const text = t.mock.fn(async () => '{"version":1}');
  class File {
    constructor(uri) {
      assert.equal(uri, asset.uri);
      this.size = fileSize;
      this.text = text;
    }
  }
  const { pickBackupFile } = loadTypeScript(require.resolve("../utils/backupFiles.ts"), {
    "expo-document-picker": { getDocumentAsync },
    "expo-file-system": { File },
  });
  return { pickBackupFile, getDocumentAsync, text };
}

const { MAX_BACKUP_BYTES } = loadTypeScript(require.resolve("../utils/travelBackup.ts"));

const uri = "content://provider/backup.json";

test("native picker rejects an oversized backup before reading and skips the cache copy", async (t) => {
  const { pickBackupFile, getDocumentAsync, text } = setup(t, { uri, size: MAX_BACKUP_BYTES + 1 });
  await assert.rejects(pickBackupFile(), /too large/);
  assert.deepEqual(getDocumentAsync.mock.calls[0].arguments[0], {
    type: "application/json",
    copyToCacheDirectory: false,
  });
  assert.equal(text.mock.callCount(), 0);
});

test("native picker reads a small backup directly and rejects an unknown size", async (t) => {
  const small = setup(t, { uri }, 13);
  assert.equal(await small.pickBackupFile(), '{"version":1}');
  assert.equal(small.text.mock.callCount(), 1);

  const unknown = setup(t, { uri }, null);
  await assert.rejects(unknown.pickBackupFile(), /size could not be determined/);
  assert.equal(unknown.text.mock.callCount(), 0);
});
