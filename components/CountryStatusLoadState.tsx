import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { useThemePreference } from "../hooks/useThemePreference";

export function CountryStatusLoadState({ onBack }: { onBack?: () => void } = {}) {
  const { theme } = useThemePreference();
  const { loadState, retryLoad, discardCorruptHistory } = useCountryStatuses();
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const isCorrupt = loadState === "corrupt";
  const isConfirming = isCorrupt && confirmDiscard;
  const buttonStyle = [
    styles.button,
    { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
  ];
  const backButton = onBack ? (
    <Pressable accessibilityRole="button" onPress={onBack} style={buttonStyle}>
      <Text style={{ color: theme.colors.text }}>Go back</Text>
    </Pressable>
  ) : null;

  if (loadState === "loading" || loadState === "ready") {
    return (
      <View style={styles.container}>
        <ActivityIndicator accessibilityLabel="Loading travel history" color={theme.colors.text} />
        {backButton}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text accessibilityRole="alert" style={[styles.message, { color: theme.colors.text }]}>
        {isCorrupt
          ? "Your saved travel history is damaged."
          : "Your travel history couldn't load."}
      </Text>
      {isConfirming ? (
        <Text style={{ color: theme.colors.textMuted, textAlign: "center" }}>
          This permanently removes the saved country statuses on this device.
        </Text>
      ) : null}
      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={isConfirming ? () => setConfirmDiscard(false) : retryLoad}
          style={buttonStyle}
        >
          <Text style={{ color: theme.colors.text }}>{isConfirming ? "Cancel" : "Try again"}</Text>
        </Pressable>
        {isCorrupt ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (confirmDiscard) {
                discardCorruptHistory();
                setConfirmDiscard(false);
              } else {
                setConfirmDiscard(true);
              }
            }}
            style={buttonStyle}
          >
            <Text style={{ color: theme.colors.warning }}>
              {confirmDiscard ? "Discard saved history" : "Start over"}
            </Text>
          </Pressable>
        ) : null}
        {backButton}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    flex: 1,
    gap: 12,
    justifyContent: "center",
    padding: 24,
  },
  message: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
  },
  button: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 20,
  },
});
