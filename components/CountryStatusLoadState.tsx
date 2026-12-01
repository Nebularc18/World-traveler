import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { useThemePreference } from "../hooks/useThemePreference";

export function CountryStatusLoadState({
  hasError,
  onRetry,
}: {
  hasError: boolean;
  onRetry: () => void;
}) {
  const { theme } = useThemePreference();

  return (
    <View style={styles.container}>
      {hasError ? (
        <>
          <Text accessibilityRole="alert" style={[styles.message, { color: theme.colors.text }]}>
            Your travel history couldn&apos;t load.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onRetry}
            style={[
              styles.button,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <Text style={{ color: theme.colors.text }}>Try again</Text>
          </Pressable>
        </>
      ) : (
        <ActivityIndicator accessibilityLabel="Loading travel history" color={theme.colors.text} />
      )}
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
  button: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 20,
  },
});
