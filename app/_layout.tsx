import { AtlasProvider } from "../hooks/useAtlas";
import { ThemeProvider } from "@react-navigation/native";
import { SplashScreen, Stack, useNavigationContainerRef } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import * as SystemUI from "expo-system-ui";

import { CountryStatusNotice } from "../components/CountryStatusNotice";
import { CountryStatusesProvider } from "../hooks/useCountryStatuses";
import { GeostatsSyncProvider } from "../hooks/useGeostatsSync";
import { ThemePreferenceProvider, useThemePreference } from "../hooks/useThemePreference";
import { toNavigationTheme } from "../theme";

void SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigation() {
  const { theme } = useThemePreference();
  const navigation = useNavigationContainerRef();
  const [hasLayout, setHasLayout] = useState(false);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => undefined);
  }, [theme.colors.background]);

  useEffect(() => {
    if (!hasLayout) {
      return;
    }
    if (navigation.isReady()) {
      SplashScreen.hide();
      return;
    }
    return navigation.addListener("ready", SplashScreen.hide);
  }, [hasLayout, navigation]);

  return (
    <ThemeProvider value={toNavigationTheme(theme)}>
      <View
        onLayout={() => setHasLayout(true)}
        style={[styles.root, { backgroundColor: theme.colors.background }]}
      >
        <StatusBar style={theme.isDark ? "light" : "dark"} />
        <Stack
          screenOptions={{
            headerShown: false, animation: "fade_from_bottom",
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        />
        <CountryStatusNotice />
      </View>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider style={styles.root}>
      <ThemePreferenceProvider>
        <CountryStatusesProvider>
          <GeostatsSyncProvider>
            <AtlasProvider><RootNavigation /></AtlasProvider>
          </GeostatsSyncProvider>
        </CountryStatusesProvider>
      </ThemePreferenceProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
