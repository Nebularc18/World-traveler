import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, Text, View } from "react-native";
import { useAtlas } from "../hooks/useAtlas";
import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { parseAtlas, archiveLimit } from "../utils/atlas";
import { exportBackupFile, pickBackupFile } from "../utils/backupFiles";
import { decryptArchive, encryptArchive, recoveryKey } from "../storage/archives";
import { readFile } from "../storage/atlasFiles";
import { Action, Field, Heading, Hint, kit, Panel, useColors } from "./AtlasKit";

export function ArchiveSettings() {
  const { book, state, backup, restore } = useAtlas();
  const { loadState, readHistory, restoreHistory } = useCountryStatuses();
  const [busy, working] = useState(false);
  const [message, tell] = useState("");
  const [key, reveal] = useState("");
  const [secret, enter] = useState("");
  const [incoming, preview] = useState<Awaited<ReturnType<typeof decryptArchive>> | null>(null);
  const [importing, showImport] = useState(false);
  const c = useColors();
  useFocusEffect(
    useCallback(
      () => () => {
        reveal("");
        enter("");
        showImport(false);
      },
      [],
    ),
  );
  const ready = state === "ready" && loadState === "ready";
  async function run(action: () => Promise<void>) {
    tell("");
    working(true);
    try {
      await action();
    } catch {
      tell("Couldn’t complete that step. Check your file, recovery key and storage, then try again.");
    } finally {
      working(false);
    }
  }
  function local(name: string) {
    void run(async () => {
      const file = await readFile(name);
      if (!file) {
        tell("No copy available for this period yet.");
        return;
      }
      preview(await decryptArchive(file));
      reveal("");
      enter("");
      showImport(false);
    });
  }
  return (
    <Panel>
      <Heading>Encrypted backups</Heading>
      <Hint>
        Changes are backed up on this device while the app is open. Keep an exported file and its recovery key
        separately to move devices or recover after uninstalling.
      </Hint>
      <Hint>
        {backup ||
          "Automatic copies include your map, journal, photos, plans, collections, map settings and goal."}
      </Hint>
      {Platform.OS === "web" && (
        <Hint>This browser keeps its recovery key in local site storage. Use HTTPS or localhost.</Hint>
      )}
      {state === "error" && (
        <Hint>The library could not be opened. Restoring a backup will replace the unreadable library.</Hint>
      )}
      {incoming ? (
        <>
          <Text style={{ color: c.text, fontWeight: "700" }}>
            {new Date(incoming.created).toLocaleString()} · {incoming.atlas.entries.length}{" "}
            {incoming.atlas.entries.length === 1 ? "entry" : "entries"} ·{" "}
            {Object.keys(incoming.history.statuses).length} marked{" "}
            {Object.keys(incoming.history.statuses).length === 1 ? "place" : "places"}
          </Text>
          {state !== "error" && (
            <Hint>
              Merge into this device? Matching entries and country statuses will be updated. Other entries stay.
              Map settings, home and goal come from the backup.
            </Hint>
          )}
          <View style={kit.row}>
            <Action
              label={state === "error" ? "Replace unreadable library" : "Merge backup"}
              primary
              disabled={busy || state === "loading" || loadState === "loading"}
              onPress={() =>
                void run(async () => {
                  await restore(incoming.atlas);
                  try {
                    await restoreHistory(incoming.history);
                  } catch {
                    tell("Library merged, but map history could not be restored. Retry to finish.");
                    return;
                  }
                  preview(null);
                  tell("Backup merged.");
                })
              }
            />
            <Action label="Cancel" disabled={busy} onPress={() => preview(null)} />
          </View>
        </>
      ) : (
        <>
          <View style={kit.row}>
            <Action
              icon="lock-outline"
              label="Export"
              primary
              disabled={busy || !ready}
              onPress={() =>
                void run(async () => {
                  const raw = await readFile("atlas");
                  const latest = raw === null ? book : parseAtlas(JSON.parse(raw));
                  await exportBackupFile(await encryptArchive(await readHistory(), latest), true);
                  tell("Keep your recovery key separately from the file.");
                })
              }
            />
            <Action
              label="Import"
              disabled={busy}
              onPress={() => {
                showImport(!importing);
                reveal("");
                enter("");
              }}
            />
            <Action
              label={key ? "Hide key" : "Show recovery key"}
              disabled={busy}
              onPress={() =>
                void run(async () => {
                  reveal(key ? "" : await recoveryKey());
                  showImport(false);
                  enter("");
                })
              }
            />
          </View>
          {!!key && (
            <>
              <Hint>Save this key privately. Anyone with both the key and file can read the backup.</Hint>
              <Text
                selectable
                style={{ color: c.text, fontFamily: Platform.OS === "ios" ? "Courier" : "monospace" }}
              >
                {key}
              </Text>
            </>
          )}
          {importing && (
            <>
              <Field
                placeholder="Recovery key from the other device"
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                value={secret}
                onChangeText={enter}
              />
              <Hint>Leave blank to use this device’s key.</Hint>
              <Action
                disabled={busy}
                label="Choose encrypted file"
                onPress={() =>
                  void run(async () => {
                    const content = await pickBackupFile(archiveLimit);
                    if (content) {
                      preview(await decryptArchive(content, secret));
                      enter("");
                      showImport(false);
                    }
                  })
                }
              />
            </>
          )}
          <Hint>Inspect a local recovery copy</Hint>
          <View style={kit.row}>
            <Action label="Latest" disabled={busy} onPress={() => local("latest")} />
            <Action label="Previous day" disabled={busy} onPress={() => local("previous")} />
          </View>
        </>
      )}
      {busy && <Hint>Working…</Hint>}
      {!!message && (
        <Text accessibilityRole="alert" style={{ color: c.text }}>
          {message}
        </Text>
      )}
    </Panel>
  );
}
