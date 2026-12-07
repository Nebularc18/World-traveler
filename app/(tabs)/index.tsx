import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { BackHandler, Keyboard, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CountryInfoSheet } from "../../components/CountryInfoSheet";
import { CountryList } from "../../components/CountryList";
import { CountryStatusLoadState } from "../../components/CountryStatusLoadState";
import { MapLegend } from "../../components/MapLegend";
import { WorldMap } from "../../components/WorldMap";
import { hasRegionPolygons } from "../../data/regionMap";
import { getCountryDivisionLabel, regionsByCode } from "../../data/regions";
import { useCountryStatuses } from "../../hooks/useCountryStatuses";
import { useThemePreference } from "../../hooks/useThemePreference";
import { getCountryByCode, getCountryStatusLabel } from "../../utils/countryHelpers";
import { countCountryRegions } from "../../utils/regionStatusChange";

const isWeb = Platform.OS === "web";

export default function MapScreen() {
  const router = useRouter();
  const { mapCountry, exploreRegions } = useLocalSearchParams<{
    mapCountry?: string;
    exploreRegions?: string;
  }>();
  const { isHydrated: isThemeHydrated, theme } = useThemePreference();
  const {
    loadState,
    statuses,
    regionStatuses,
    setCountryStatus,
    setRegionStatus,
    toggleRegionVisited,
  } = useCountryStatuses();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [isBrowsing, setIsBrowsing] = useState(false);
  const [focusTarget, setFocusTarget] = useState<{ code: string } | null>(null);
  const [activeRegionCountryCode, setActiveRegionCountryCode] = useState<string | null>(null);
  const [lastTappedRegionCode, setLastTappedRegionCode] = useState<string | null>(null);
  const [regionSaveError, setRegionSaveError] = useState<string | null>(null);

  const showCountryList = isWeb || isBrowsing;
  const selectedCountry = getCountryByCode(selectedCode);
  const activeRegionCountry = getCountryByCode(activeRegionCountryCode);
  const lastTappedRegion = lastTappedRegionCode ? regionsByCode[lastTappedRegionCode] ?? null : null;
  const { colors } = theme;

  const activeRegionCounts = useMemo(
    () => (activeRegionCountryCode ? countCountryRegions(regionStatuses, activeRegionCountryCode) : null),
    [activeRegionCountryCode, regionStatuses],
  );
  const activeDivisionLabel = useMemo(
    () => (activeRegionCountryCode ? getCountryDivisionLabel(activeRegionCountryCode) : null),
    [activeRegionCountryCode],
  );

  const closeCountryList = useCallback(() => {
    Keyboard.dismiss();
    setIsBrowsing(false);
  }, []);

  const exitRegionMode = useCallback(() => {
    setActiveRegionCountryCode(null);
    setLastTappedRegionCode(null);
    setRegionSaveError(null);
  }, []);

  const showOnMap = useCallback((code: string, openRegions = false) => {
    closeCountryList();
    setSelectedCode(null);
    setFocusTarget({ code });
    if (openRegions && hasRegionPolygons(code)) {
      setActiveRegionCountryCode(code);
      setLastTappedRegionCode(null);
    } else {
      setActiveRegionCountryCode(null);
      setLastTappedRegionCode(null);
    }
  }, [closeCountryList]);

  const selectMapCountry = useCallback((code: string) => {
    if (activeRegionCountryCode) {
      if (code === activeRegionCountryCode) {
        return;
      }
      exitRegionMode();
    }
    setFocusTarget(null);
    setSelectedCode(code);
  }, [activeRegionCountryCode, exitRegionMode]);

  const handleRegionPress = useCallback((regionCode: string) => {
    setLastTappedRegionCode(regionCode);
    setRegionSaveError(null);
    void toggleRegionVisited(regionCode).catch(() => {
      setRegionSaveError("Couldn't save region status. Try again.");
    });
  }, [toggleRegionVisited]);

  const clearMapFocus = useCallback(() => {
    setFocusTarget(null);
    exitRegionMode();
  }, [exitRegionMode]);

  useFocusEffect(
    useCallback(() => {
      if (!isWeb && typeof mapCountry === "string" && getCountryByCode(mapCountry)) {
        showOnMap(mapCountry, exploreRegions === "1");
        router.setParams({ mapCountry: undefined, exploreRegions: undefined });
      }
    }, [exploreRegions, mapCountry, router, showOnMap]),
  );

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android" || (!isBrowsing && !activeRegionCountryCode)) {
        return;
      }

      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        if (isBrowsing) {
          closeCountryList();
          return true;
        }
        if (activeRegionCountryCode) {
          exitRegionMode();
          return true;
        }
        return false;
      });
      return () => subscription.remove();
    }, [activeRegionCountryCode, closeCountryList, exitRegionMode, isBrowsing]),
  );

  const lastTappedRegionStatus = lastTappedRegion
    ? regionStatuses[lastTappedRegion.code] ?? "unmarked"
    : "unmarked";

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
                activeRegionCountryCode={activeRegionCountryCode}
                focusTarget={focusTarget}
                immersive
                onCountryPress={selectMapCountry}
                onRegionPress={handleRegionPress}
                onReset={clearMapFocus}
                regionStatuses={regionStatuses}
                selectedCode={selectedCode ?? focusTarget?.code ?? null}
                statuses={statuses}
              />

              {activeRegionCountry && activeRegionCounts && activeDivisionLabel ? (
                <View style={styles.regionTopBar}>
                  <Pressable
                    accessibilityLabel="Exit region mode"
                    accessibilityRole="button"
                    onPress={exitRegionMode}
                    style={[
                      styles.regionPill,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <MaterialCommunityIcons color={colors.text} name="arrow-left" size={20} />
                    <View style={styles.regionPillText}>
                      <Text numberOfLines={1} style={[styles.regionCountryName, { color: colors.text }]}>
                        {activeRegionCountry.name}
                      </Text>
                      <Text style={[styles.regionCountText, { color: colors.textMuted }]}>
                        {activeRegionCounts.visited}/{activeRegionCounts.total}{" "}
                        {activeDivisionLabel.plural.toLowerCase()}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    accessibilityLabel={`Open ${activeRegionCountry.name} checklist`}
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({
                        pathname: "/country/[code]",
                        params: { code: activeRegionCountry.code },
                      })
                    }
                    style={[
                      styles.listShortcutButton,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <MaterialCommunityIcons color={colors.primary} name="format-list-checks" size={20} />
                    <Text style={{ color: colors.text, fontWeight: "600" }}>List</Text>
                  </Pressable>
                </View>
              ) : (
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
                  <Text style={{ color: colors.text, fontWeight: "600" }}>Countries</Text>
                </Pressable>
              )}

              {activeRegionCountry ? (
                <View style={styles.regionBottomBar}>
                  {lastTappedRegion && lastTappedRegion.countryCode === activeRegionCountry.code ? (
                    <View
                      style={[
                        styles.regionSelectionCard,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <View style={styles.regionSelectionText}>
                        <Text style={[styles.regionSelectionName, { color: colors.text }]}>
                          {lastTappedRegion.name}
                        </Text>
                        <Text style={[styles.regionSelectionStatus, { color: regionSaveError ? colors.warning : colors.textMuted }]}>
                          {regionSaveError ?? `${lastTappedRegion.type} · ${getCountryStatusLabel(lastTappedRegionStatus)}`}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityLabel={
                          lastTappedRegionStatus === "wishlisted"
                            ? `Remove ${lastTappedRegion.name} from wishlist`
                            : `Add ${lastTappedRegion.name} to wishlist`
                        }
                        accessibilityRole="button"
                        onPress={() => {
                          setRegionSaveError(null);
                          void setRegionStatus(
                            lastTappedRegion.code,
                            lastTappedRegionStatus === "wishlisted" ? "unmarked" : "wishlisted",
                          ).catch(() => {
                            setRegionSaveError("Couldn't save region status. Try again.");
                          });
                        }}
                        style={[
                          styles.regionMiniButton,
                          {
                            backgroundColor:
                              lastTappedRegionStatus === "wishlisted" ? colors.warningSoft : colors.cardAlt,
                            borderColor:
                              lastTappedRegionStatus === "wishlisted" ? colors.warning : colors.border,
                          },
                        ]}
                      >
                        <MaterialCommunityIcons
                          color={
                            lastTappedRegionStatus === "wishlisted" ? colors.mapWishlisted : colors.textMuted
                          }
                          name={lastTappedRegionStatus === "wishlisted" ? "bookmark" : "bookmark-outline"}
                          size={18}
                        />
                      </Pressable>
                    </View>
                  ) : (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.regionHintPill,
                        { backgroundColor: colors.surface, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.regionHintText, { color: colors.textMuted }]}>
                        Tap any {activeDivisionLabel?.singular.toLowerCase() ?? "region"} to mark visited
                      </Text>
                    </View>
                  )}
                </View>
              ) : (
                <View pointerEvents="none" style={styles.legend}>
                  <MapLegend />
                </View>
              )}
            </View>
          ) : null}

          {showCountryList ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}>
              <CountryList
                onBack={isWeb ? undefined : closeCountryList}
                onCountryPress={setSelectedCode}
                regionStatuses={regionStatuses}
                statuses={statuses}
              />
            </View>
          ) : null}

          {selectedCountry ? (
            <CountryInfoSheet
              key={selectedCountry.code}
              country={selectedCountry}
              onClose={() => setSelectedCode(null)}
              onExploreRegionsOnMap={
                !isWeb && hasRegionPolygons(selectedCountry.code)
                  ? () => showOnMap(selectedCountry.code, true)
                  : undefined
              }
              onManageRegions={() => {
                const code = selectedCountry.code;
                setSelectedCode(null);
                router.push({ pathname: "/country/[code]", params: { code } });
              }}
              onSelectStatus={(status) => setCountryStatus(selectedCountry.code, status)}
              onShowOnMap={isWeb ? undefined : () => showOnMap(selectedCountry.code, false)}
              regionStatuses={regionStatuses}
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
    left: 16,
    minHeight: 44,
    paddingHorizontal: 14,
    position: "absolute",
    top: 20,
  },
  regionTopBar: {
    flexDirection: "row",
    gap: 8,
    left: 16,
    position: "absolute",
    right: 72,
    top: 20,
  },
  regionPill: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  regionPillText: {
    flex: 1,
  },
  regionCountryName: {
    fontSize: 15,
    fontWeight: "700",
  },
  regionCountText: {
    fontSize: 12,
    fontWeight: "600",
  },
  listShortcutButton: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  regionBottomBar: {
    alignItems: "center",
    bottom: 14,
    left: 16,
    position: "absolute",
    right: 16,
  },
  regionSelectionCard: {
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    maxWidth: 420,
    paddingHorizontal: 16,
    paddingVertical: 12,
    width: "100%",
  },
  regionSelectionText: {
    flex: 1,
    gap: 2,
  },
  regionSelectionName: {
    fontSize: 16,
    fontWeight: "700",
  },
  regionSelectionStatus: {
    fontSize: 13,
  },
  regionMiniButton: {
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    height: 38,
    justifyContent: "center",
    width: 38,
  },
  regionHintPill: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  regionHintText: {
    fontSize: 13,
    fontWeight: "600",
  },
  legend: {
    alignItems: "center",
    bottom: 14,
    left: 12,
    position: "absolute",
    right: 12,
  },
});
