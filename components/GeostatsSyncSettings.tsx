import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { useGeostatsSync } from "../hooks/useGeostatsSync";
import { useThemePreference } from "../hooks/useThemePreference";
import { GeostatsSyncError, type GeostatsSyncRunResult } from "../utils/geostatsSync";

function formatTimestamp(iso: string | null): string {
  if (!iso) {
    return "Never";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString();
}

function maskToken(token: string): string {
  if (token.length <= 6) {
    return "••••••••";
  }
  return `••••••••${token.slice(-4)}`;
}

function describeSyncResult(result: GeostatsSyncRunResult | null): { message: string; error?: boolean } | null {
  if (!result) {
    return null;
  }
  if (result.status === "error") {
    return { message: result.error, error: true };
  }
  if (result.status === "not_modified") {
    return { message: "Up to date. No changes from Geostats." };
  }
  const dates = result.addedVisitDates ?? 0;
  if (result.addedCodes.length === 0 && dates === 0) {
    return { message: "Up to date. No new visits from Geostats." };
  }
  const changes = [];
  if (result.addedCodes.length > 0) {
    changes.push(`${result.addedCodes.length} new ${result.addedCodes.length === 1 ? "destination" : "destinations"}`);
  }
  if (dates > 0) {
    changes.push(`${dates} visit ${dates === 1 ? "date" : "dates"}`);
  }
  return { message: `Imported ${changes.join(" and ")} from Geostats.` };
}

export function GeostatsSyncSettings() {
  const {
    theme: { colors },
  } = useThemePreference();
  const { loadState } = useCountryStatuses();
  const { config, isLoaded, isSyncing, connect, syncNow, disconnect } = useGeostatsSync();

  const [feedUrl, setFeedUrl] = useState("");
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; error?: boolean } | null>(null);

  const showForm = !config || isEditing;

  function renderButton(
    label: string,
    onPress: () => void,
    { disabled = false, primary = false }: { disabled?: boolean; primary?: boolean } = {},
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: primary ? colors.primarySoft : colors.cardAlt,
            borderColor: primary ? colors.primary : colors.border,
            opacity: disabled || pressed ? 0.6 : 1,
          },
        ]}
      >
        <Text style={[styles.buttonText, { color: primary ? colors.primary : colors.text }]}>{label}</Text>
      </Pressable>
    );
  }

  async function handleSave() {
    setBusy(true);
    setFeedback(null);
    try {
      const result = await connect({ feedUrl, token });
      setIsEditing(false);
      setShowToken(false);
      setConfirmingDisconnect(false);
      setFeedback(
        describeSyncResult(result) ?? {
          message: "Geostats connected. Sync will run once your travel history finishes loading.",
        },
      );
    } catch (error) {
      setFeedback({
        message: error instanceof GeostatsSyncError ? error.message : "Couldn't save Geostats settings. Try again.",
        error: true,
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSyncNow() {
    setBusy(true);
    setFeedback(null);
    try {
      const result = await syncNow();
      setFeedback(describeSyncResult(result));
    } catch {
      setFeedback({ message: "Couldn't sync with Geostats. Try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  async function handleDisconnect() {
    setBusy(true);
    setFeedback(null);
    try {
      await disconnect();
      setFeedUrl("");
      setToken("");
      setShowToken(false);
      setIsEditing(false);
      setConfirmingDisconnect(false);
      setFeedback({ message: "Disconnected from Geostats. Your saved country statuses were not changed." });
    } catch {
      setFeedback({ message: "Couldn't disconnect from Geostats. Try again.", error: true });
    } finally {
      setBusy(false);
    }
  }

  function startEditing() {
    setFeedUrl(config?.feedUrl ?? "");
    setToken(config?.token ?? "");
    setShowToken(false);
    setConfirmingDisconnect(false);
    setFeedback(null);
    setIsEditing(true);
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          Geostats sync
        </Text>
        {config ? (
          <View style={[styles.badge, { backgroundColor: colors.successSoft }]}>
            <Text style={[styles.badgeText, { color: colors.success }]}>Connected</Text>
          </View>
        ) : null}
      </View>

      <Text style={[styles.description, { color: colors.textMuted }]}>
        Mark destinations visited using your Geostats finds. Visit dates are added when the feed provides them.
      </Text>

      {!isLoaded ? (
        <Text style={{ color: colors.textMuted }}>Loading sync settings...</Text>
      ) : showForm ? (
        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>Feed URL</Text>
            <TextInput
              accessibilityLabel="Geostats feed URL"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!busy}
              keyboardType="url"
              onChangeText={setFeedUrl}
              placeholder="https://example.com/integrations/world-traveler/visited-countries"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
              ]}
              value={feedUrl}
            />
          </View>

          <View style={styles.field}>
            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: colors.text }]}>Read-only token</Text>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => setShowToken((current) => !current)}
              >
                <Text style={[styles.toggleText, { color: colors.primary }]}>
                  {showToken ? "Hide" : "Show"}
                </Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Geostats read-only token"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!busy}
              onChangeText={setToken}
              placeholder="Paste your WORLD_TRAVELER_READ token"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showToken}
              style={[
                styles.input,
                { backgroundColor: colors.card, borderColor: colors.border, color: colors.text },
              ]}
              value={token}
            />
          </View>

          <View style={styles.actions}>
            {renderButton(busy ? "Connecting..." : "Save & connect", () => void handleSave(), {
              disabled: busy,
              primary: true,
            })}
            {isEditing
              ? renderButton(
                  "Cancel",
                  () => {
                    setIsEditing(false);
                    setShowToken(false);
                    setFeedback(null);
                  },
                  { disabled: busy },
                )
              : null}
          </View>
        </View>
      ) : (
        <>
          <View style={[styles.statusBox, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
            <Text numberOfLines={1} style={[styles.metaLine, { color: colors.text }]}>
              Feed: {config.feedUrl}
            </Text>
            <Text style={[styles.metaLine, { color: colors.textMuted }]}>
              Token: {maskToken(config.token)}
            </Text>
            <Text style={[styles.metaLine, { color: colors.textMuted }]}>
              Last checked: {formatTimestamp(config.lastCheckedAt)}
            </Text>
            {config.lastSyncedAt ? (
              <Text style={[styles.metaLine, { color: colors.textMuted }]}>
                Last synced: {formatTimestamp(config.lastSyncedAt)} ·{" "}
                {config.lastAddedCount === 0
                  ? "0 new countries"
                  : `${config.lastAddedCount} newly marked`}
              </Text>
            ) : null}
          </View>

          {config.lastError ? (
            <Text accessibilityRole="alert" style={[styles.errorText, { color: colors.warning }]}>
              Last error: {config.lastError}
            </Text>
          ) : null}

          {confirmingDisconnect ? (
            <>
              <Text style={{ color: colors.textMuted }}>
                Disconnecting removes the saved feed URL, token, and sync revision from this device. Your country
                statuses will not be changed.
              </Text>
              <View style={styles.actions}>
                {renderButton(busy ? "Disconnecting..." : "Confirm disconnect", () => void handleDisconnect(), {
                  disabled: busy,
                })}
                {renderButton("Cancel", () => setConfirmingDisconnect(false), { disabled: busy })}
              </View>
            </>
          ) : (
            <View style={styles.actions}>
              {renderButton(isSyncing ? "Syncing..." : "Sync now", () => void handleSyncNow(), {
                disabled: busy || isSyncing || loadState !== "ready",
                primary: true,
              })}
              {renderButton("Edit", startEditing, { disabled: busy })}
              {renderButton("Disconnect", () => setConfirmingDisconnect(true), {
                disabled: busy,
              })}
            </View>
          )}
        </>
      )}

      {feedback ? (
        <Text
          accessibilityRole="alert"
          style={[styles.feedbackText, { color: feedback.error ? colors.warning : colors.text }]}
        >
          {feedback.message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, borderWidth: 1, gap: 12, padding: 18 },
  headerRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", gap: 8 },
  title: { fontSize: 20, fontWeight: "700" },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontWeight: "700" },
  description: { lineHeight: 20 },
  form: { gap: 12 },
  field: { gap: 6 },
  labelRow: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  label: { fontSize: 14, fontWeight: "600" },
  toggleText: { fontSize: 14, fontWeight: "600" },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 14,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  statusBox: { borderRadius: 16, borderWidth: 1, gap: 4, padding: 12 },
  metaLine: { fontSize: 13, lineHeight: 18 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  button: {
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 14,
  },
  buttonText: { fontWeight: "600" },
  errorText: { fontSize: 13, fontWeight: "600", lineHeight: 18 },
  feedbackText: { fontSize: 14, lineHeight: 20 },
});
