import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { useThemePreference } from "../hooks/useThemePreference";
import type { TravelHistory } from "../storage/countryStatusData";
import { exportBackupFile, pickBackupFile } from "../utils/backupFiles";
import { isVisitedStatus } from "../utils/countryHelpers";
import { InvalidBackupError, parseTravelBackupHistory, serializeTravelBackup } from "../utils/travelBackup";

export function TravelBackupSettings() {
  const { theme: { colors } } = useThemePreference();
  const { loadState, readHistory, restoreHistory } = useCountryStatuses();
  const [backup, setBackup] = useState<TravelHistory | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean } | null>(null);
  const canRestore = loadState === "ready" || loadState === "corrupt";
  const backupStatuses = backup ? Object.values(backup.statuses) : [];
  const visited = backupStatuses.filter((status) => isVisitedStatus(status)).length;
  const wishlisted = backupStatuses.filter((status) => status === "wishlisted").length;
  const transited = backupStatuses.filter((status) => status === "transited").length;
  const backupRegions = backup ? Object.values(backup.regionStatuses) : [];
  const visitedRegions = backupRegions.filter((status) => status === "visited").length;

  async function run(action: () => Promise<void>, errorMessage: string) {
    setBusy(true);
    setFeedback(null);
    try {
      await action();
    } catch (error) {
      setFeedback({ message: error instanceof InvalidBackupError ? error.message : errorMessage, error: true });
    } finally {
      setBusy(false);
    }
  }

  function action(label: string, onPress: () => void, disabled = false) {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.cardAlt, borderColor: colors.border, opacity: disabled || pressed ? 0.6 : 1 },
        ]}
      >
        <Text style={{ color: colors.text }}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>History only · unencrypted</Text>
      <Text style={{ color: colors.textMuted }}>
        For older versions. Includes country notes and dates. Excludes journals, plans, photos and collections.
      </Text>
      {backup ? (
        <>
          <Text style={{ color: colors.text }}>
            {visited} visited · {wishlisted} on the wishlist
            {transited > 0 ? ` · ${transited} transited` : ""}
            {backupRegions.length > 0 ? ` · ${visitedRegions} regions visited` : ""}
          </Text>
          <Text style={{ color: colors.textMuted }}>
            {loadState === "corrupt"
              ? "Restoring will replace the damaged history with this backup."
              : "The backup updates countries it contains. Your other countries keep their current status."}
          </Text>
          <View style={styles.actions}>
            {action("Restore backup", () => {
              void run(async () => {
                await restoreHistory(backup);
                setBackup(null);
                setFeedback({ message: "Travel history restored." });
              }, "Couldn’t restore the backup. Try again.");
            }, busy || !canRestore)}
            {action("Cancel", () => {
              setBackup(null);
              setFeedback(null);
            }, busy)}
          </View>
        </>
      ) : (
        <View style={styles.actions}>
          {action("Export backup", () => {
            void run(async () => {
              await exportBackupFile(serializeTravelBackup(await readHistory()));
            }, "Couldn’t export a backup. Try again.");
          }, busy || loadState !== "ready")}
          {action("Choose backup", () => {
            void run(async () => {
              const content = await pickBackupFile();
              if (content !== null) {
                setBackup(parseTravelBackupHistory(content));
              }
            }, "Couldn’t open the backup. Try choosing the file again.");
          }, busy || !canRestore)}
        </View>
      )}
      {feedback ? (
        <Text accessibilityRole="alert" style={{ color: feedback.error ? colors.warning : colors.text }}>
          {feedback.message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, borderWidth: 1, gap: 12, padding: 18 },
  title: { fontSize: 20, fontWeight: "700" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  button: {
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
  },
});
