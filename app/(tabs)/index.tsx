import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { BackHandler, Keyboard, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CountryInfoSheet } from "../../components/CountryInfoSheet";
import { CountryList } from "../../components/CountryList";
import { CountryStatusLoadState } from "../../components/CountryStatusLoadState";
import { MapLegend } from "../../components/MapLegend";
import { WorldMap } from "../../components/WorldMap";
import { useCountryStatuses } from "../../hooks/useCountryStatuses";
import { useThemePreference } from "../../hooks/useThemePreference";
import { getCountryByCode } from "../../utils/countryHelpers";

const isWeb = Platform.OS === "web";

export default function MapScreen() {
  const router = useRouter();
  const { mapCountry } = useLocalSearchParams<{ mapCountry?: string }>();
  const { isHydrated: isThemeHydrated, theme } = useThemePreference();
  const { loadState, statuses, setCountryStatus } = useCountryStatuses();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [focusTarget, setFocusTarget] = useState<{ code: string } | null>(null);
  const showCountryList = isWeb || isBrowsing;
  const selectedCountry = getCountryByCode(selectedCode);
  const { colors } = theme;

  const closeCountryList = useCallback(() => {
    Keyboard.dismiss();
    setIsBrowsing(false);
  }, []);

  const showOnMap = useCallback((code: string) => {
    closeCountryList();
    setSelectedCode(null);
    setFocusTarget({ code });
  }, [closeCountryList]);

  const selectMapCountry = useCallback((code: string) => {
    setFocusTarget(null);
    setSelectedCode(code);
  }, []);
  const clearMapFocus = useCallback(() => setFocusTarget(null), []);

  useFocusEffect(
    useCallback(() => {
      if (!isWeb && typeof mapCountry === "string" && getCountryByCode(mapCountry)) {
        showOnMap(mapCountry);
        router.setParams({ mapCountry: undefined });
      }
    }, [mapCountry, router, showOnMap]),
  );

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android" || !isBrowsing) {
        return;
      }

      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        closeCountryList();
        return true;
      });
      return () => subscription.remove();
    }, [closeCountryList, isBrowsing]),
  );

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: showCountryList ? colors.background : colors.mapOcean }]}
    >
      {loadState !== "ready" || !isThemeHydrated ? (
        <CountryStatusLoadState />
      ) : (
        <View style={styles.screen}>
          {!isWeb ? (
            <View
              accessibilityElementsHidden={showCountryList}
              importantForAccessibility={showCountryList ? "no-hide-descendants" : "auto"}
              pointerEvents={showCountryList ? "none" : "auto"}
              style={styles.screen}
            >
              <WorldMap
                focusTarget={focusTarget}
                immersive
                onCountryPress={selectMapCountry}
                onReset={clearMapFocus}
                selectedCode={selectedCode ?? focusTarget?.code ?? null}
                statuses={statuses}
              />
              <Pressable
                accessibilityLabel="Browse and search countries"
                accessibilityRole="button"
                onPress={() => setIsBrowsing(true)}
                style={[
                  styles.searchButton,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <MaterialCommunityIcons color={colors.text} name="magnify" size={20} />
                <Text style={{ color: colors.text }}>Countries</Text>
              </Pressable>
              <View pointerEvents="none" style={styles.legend}>
                <MapLegend />
              </View>
            </View>
          ) : null}

          {showCountryList ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}>
              <CountryList
                onBack={isWeb ? undefined : closeCountryList}
                onCountryPress={setSelectedCode}
                statuses={statuses}
              />
            </View>
          ) : null}

          {selectedCountry ? (
            <CountryInfoSheet
              key={selectedCountry.code}
              country={selectedCountry}
              onClose={() => setSelectedCode(null)}
              onSelectStatus={(status) => setCountryStatus(selectedCountry.code, status)}
              onShowOnMap={isWeb ? undefined : () => showOnMap(selectedCountry.code)}
              status={statuses[selectedCountry.code] ?? "unmarked"}
            />
          ) : null}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  searchButton: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    left: 20,
    minHeight: 44,
    paddingHorizontal: 12,
    position: "absolute",
    top: 20,
  },
  legend: {
    alignItems: "center",
    bottom: 14,
    left: 12,
    position: "absolute",
    right: 12,
  },
});
