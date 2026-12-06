import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useGeostatsSync } from "../../hooks/useGeostatsSync";
import { useThemePreference } from "../../hooks/useThemePreference";
import { GeostatsSyncError, parseGeostatsDeepLinkParams } from "../../utils/geostatsSync";

function maskToken(token: string): string {
  if (token.length <= 6) {
    return "••••••••";
  }
  return `••••••••${token.slice(-4)}`;
}

export default function GeostatsDeepLinkScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ url?: string | string[]; token?: string | string[] }>();
  const {
    theme: { colors },
  } = useThemePreference();
  const { config, connect } = useGeostatsSync();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsed = useMemo(() => {
    try {
      return {
        credentials: parseGeostatsDeepLinkParams({ url: params.url, token: params.token }),
        error: null,
      };
    } catch (err) {
      return {
        credentials: null,
        error: err instanceof GeostatsSyncError ? err.message : "This Geostats setup link is invalid.",
      };
    }
  }, [params.token, params.url]);

  function openSettings() {
    router.replace("/settings");
  }

  function handleCancel() {
    if (router.canGoBack()) {
      router.back();
    } else {
      openSettings();
    }
  }

  async function handleConfirm() {
    if (!parsed.credentials) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await connect(parsed.credentials);
      openSettings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save the Geostats connection.");
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
            Connect Geostats
          </Text>

          {parsed.credentials ? (
            <>
              <Text style={[styles.body, { color: colors.textMuted }]}>
                Confirm connecting this Geostats feed to World Traveler. Countries found in Geostats will be marked as
                visited (including wishlisted countries), while existing visited countries are never overwritten or
                removed.
              </Text>

              <View style={[styles.details, { backgroundColor: colors.cardAlt, borderColor: colors.border }]}>
                <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Feed URL</Text>
                <Text style={[styles.detailValue, { color: colors.text }]}>{parsed.credentials.feedUrl}</Text>
                <Text style={[styles.detailLabel, { color: colors.textMuted }]}>Read-only token</Text>
                <Text style={[styles.detailValue, { color: colors.text }]}>
                  {maskToken(parsed.credentials.token)}
                </Text>
              </View>

              {config ? (
                <View style={[styles.notice, { backgroundColor: colors.warningSoft, borderColor: colors.warning }]}>
                  <Text style={[styles.noticeText, { color: colors.text }]}>
                    A Geostats connection ({config.feedUrl}) is already saved on this device. Confirming will replace
                    it without changing your saved country statuses.
                  </Text>
                </View>
              ) : null}

              {error ? (
                <Text accessibilityRole="alert" style={[styles.errorText, { color: colors.warning }]}>
                  {error}
                </Text>
              ) : null}

              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => void handleConfirm()}
                  style={({ pressed }) => [
                    styles.button,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primary,
                      opacity: busy || pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.buttonText, { color: colors.primary }]}>
                    {busy ? "Connecting..." : config ? "Replace & sync" : "Connect & sync"}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={handleCancel}
                  style={({ pressed }) => [
                    styles.button,
                    {
                      backgroundColor: colors.cardAlt,
                      borderColor: colors.border,
                      opacity: busy || pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.buttonText, { color: colors.text }]}>Cancel</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text accessibilityRole="alert" style={[styles.body, { color: colors.warning }]}>
                {parsed.error}
              </Text>
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={openSettings}
                  style={({ pressed }) => [
                    styles.button,
                    {
                      backgroundColor: colors.cardAlt,
                      borderColor: colors.border,
                      opacity: pressed ? 0.6 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.buttonText, { color: colors.text }]}>Open Settings</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, justifyContent: "center", padding: 16 },
  card: { borderRadius: 24, borderWidth: 1, gap: 14, padding: 20 },
  title: { fontSize: 24, fontWeight: "800" },
  body: { fontSize: 15, lineHeight: 22 },
  details: { borderRadius: 16, borderWidth: 1, gap: 4, padding: 12 },
  detailLabel: { fontSize: 12, fontWeight: "600", marginTop: 4 },
  detailValue: { fontSize: 14, lineHeight: 20 },
  notice: { borderRadius: 14, borderWidth: 1, padding: 12 },
  noticeText: { fontSize: 13, lineHeight: 19 },
  errorText: { fontSize: 14, fontWeight: "600", lineHeight: 20 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  button: {
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 16,
  },
  buttonText: { fontWeight: "700" },
});
