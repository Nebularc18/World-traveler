import {MapPreferences} from "../../components/MapPreferences";
import {ArchiveSettings} from "../../components/ArchiveSettings";
import { useCallback, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GeostatsSyncSettings } from "../../components/GeostatsSyncSettings";
import { ThemePreviewCard } from "../../components/ThemePreviewCard";
import { TravelCountingSettings } from "../../components/TravelCountingSettings";
import { TravelBackupSettings } from "../../components/TravelBackupSettings";
import { useThemePreference } from "../../hooks/useThemePreference";
import type { ThemePreference } from "../../theme/types";

const themeOptions: { title: string; description: string; value: ThemePreference }[] = [
  {
    title: "Follow system",
    description: "Use the device appearance setting and switch the app immediately when it changes.",
    value: "system",
  },
  {
    title: "Light",
    description: "Warm atlas paper tones with strong map contrast.",
    value: "light",
  },
  {
    title: "Dark",
    description: "A darker palette for the map and app.",
    value: "dark",
  },
];

export default function SettingsScreen() {
  const { preference, setPreference, theme } = useThemePreference();
  const [themeError, setThemeError] = useState<string | null>(null);
  const lastThemeRequestId = useRef(0);

  const handleSelectPreference = useCallback(
    async (value: ThemePreference) => {
      const requestId = lastThemeRequestId.current + 1;
      lastThemeRequestId.current = requestId;
      setThemeError(null);

      try {
        await setPreference(value);
      } catch {
        if (requestId === lastThemeRequestId.current) {
          setThemeError("Theme preference could not be saved. Your previous saved theme was restored.");
        }
      }
    },
    [setPreference],
  );

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Appearance</Text>
        </View>

        <View style={styles.options}>
          {themeOptions.map((option) => (
            <ThemePreviewCard
              key={option.value}
              description={option.description}
              onPress={handleSelectPreference}
              selected={preference === option.value}
              title={option.title}
              value={option.value}
            />
          ))}
        </View>
        {themeError ? (
          <Text style={[styles.errorText, { color: theme.colors.warning }]}>{themeError}</Text>
        ) : null}
        <MapPreferences/>
        <ArchiveSettings/>
        <TravelCountingSettings />
        <GeostatsSyncSettings />
        <TravelBackupSettings />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: 22,
    paddingBottom: 28,
    paddingHorizontal: 16,
  },
  header: {
    gap: 8,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
  },
  options: {
    gap: 14,
  },
  errorText: {
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 20,
  },
});
