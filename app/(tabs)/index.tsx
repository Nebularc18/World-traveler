import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState, useEffect } from "react";
import { BackHandler, Keyboard, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useIsFocused } from "@react-navigation/native";
import { Globe } from "../../components/Globe";
import { useAtlas } from "../../hooks/useAtlas";
import { CountryInfoSheet } from "../../components/CountryInfoSheet";
import { CountryList } from "../../components/CountryList";
import { CountryStatusLoadState } from "../../components/CountryStatusLoadState";
import { countries } from "../../data/countries";
import { calculateTravelStats, formatPercentage } from "../../utils/stats";
import { useDestinationGoal } from "../../hooks/useDestinationGoal";
import { MapLegend } from "../../components/MapLegend";
import { WorldMap, type WorldMapHandle } from "../../components/WorldMap";
import { hasRegionPolygons } from "../../data/regionMap";
import { getCountryDivisionLabel, regionsByCode } from "../../data/regions";
import { useCountryStatuses } from "../../hooks/useCountryStatuses";
import { useThemePreference } from "../../hooks/useThemePreference";
import { getCountryByCode, getCountryStatusLabel } from "../../utils/countryHelpers";
import { countCountryRegions } from "../../utils/regionStatusChange";
import { visibleMapStatuses } from "../../utils/mapFill";
import { getVisitYears, statusesAsOfYear } from "../../utils/visitTimeline";

export default function MapScreen() {
  const router = useRouter();
  const mapRef = useRef<WorldMapHandle>(null);
  const { mapCountry, exploreRegions, throughYear } = useLocalSearchParams<{
    mapCountry?: string;
    throughYear?: string;
    exploreRegions?: string;
  }>();
  const { isHydrated: isThemeHydrated, theme } = useThemePreference();
  const {
    loadState,
    statuses,
    regionStatuses,
    visitDates,
    homeCountry,
    territoryParents,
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
  const [activeTimelineYear, setActiveTimelineYear] = useState<number | null>(null);

  const { book, tick } = useAtlas();
  const [globe, setGlobe] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [playing, play] = useState(false);
  const focused = useIsFocused();
  const stats = useMemo(
    () => calculateTravelStats(countries, statuses, {}, territoryParents),
    [statuses, territoryParents],
  );
  const { goal } = useDestinationGoal(stats.totalCountries);
  const visitYears = useMemo(() => getVisitYears(visitDates, statuses), [statuses, visitDates]);
  const effectiveTimelineYear =
    activeTimelineYear !== null && visitYears.includes(activeTimelineYear) ? activeTimelineYear : null;
  useEffect(() => {
    if (!playing) return;
    if (!focused || !effectiveTimelineYear || isBrowsing || selectedCode || activeRegionCountryCode) {
      play(false);
      return;
    }
    const next = visitYears[visitYears.indexOf(effectiveTimelineYear) + 1];
    const timer = setTimeout(() => {
      if (next) setActiveTimelineYear(next);
      else play(false);
    }, 1450);
    return () => clearTimeout(timer);
  }, [playing, focused, effectiveTimelineYear, isBrowsing, selectedCode, activeRegionCountryCode, visitYears]);
  const visibleStatuses = useMemo(() => visibleMapStatuses(statuses, book.wishlist), [statuses, book.wishlist]);
  const visibleRegions = useMemo(() => visibleMapStatuses(regionStatuses, book.wishlist), [regionStatuses, book.wishlist]);
  const displayedStatuses = useMemo(
    () =>
      effectiveTimelineYear !== null
        ? statusesAsOfYear(statuses, visitDates, effectiveTimelineYear)
        : visibleStatuses,
    [effectiveTimelineYear, statuses, visitDates, visibleStatuses],
  );
  const hasLived = useMemo(
    () => Object.values(displayedStatuses).some((status) => status === "lived"),
    [displayedStatuses],
  );
  const hasTransited = useMemo(
    () => Object.values(displayedStatuses).some((status) => status === "transited"),
    [displayedStatuses],
  );
  const timelineVisitedCount = useMemo(
    () => (effectiveTimelineYear !== null ? Object.keys(displayedStatuses).length : 0),
    [displayedStatuses, effectiveTimelineYear],
  );

  const selectedCountry = getCountryByCode(selectedCode);
  const activeRegionCountry = getCountryByCode(activeRegionCountryCode);
  const lastTappedRegion = lastTappedRegionCode ? (regionsByCode[lastTappedRegionCode] ?? null) : null;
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

  const showOnMap = useCallback(
    (code: string, openRegions = false) => {
      closeCountryList();
      setSelectedCode(null);
      setActiveTimelineYear(null);
      setGlobe(false);
      setHidden(false);
      setFocusTarget({ code });
      if (openRegions && hasRegionPolygons(code)) {
        setActiveRegionCountryCode(code);
        setLastTappedRegionCode(null);
      } else {
        setActiveRegionCountryCode(null);
        setLastTappedRegionCode(null);
      }
    },
    [closeCountryList],
  );

  const selectMapCountry = useCallback(
    (code: string) => {
      if (activeRegionCountryCode) {
        if (code === activeRegionCountryCode) {
          return;
        }
        exitRegionMode();
      }
      setFocusTarget(null);
      setSelectedCode(code);
    },
    [activeRegionCountryCode, exitRegionMode],
  );

  const handleRegionPress = useCallback(
    (regionCode: string) => {
      tick();
      setLastTappedRegionCode(regionCode);
      setRegionSaveError(null);
      void toggleRegionVisited(regionCode).catch(() => {
        setRegionSaveError("Couldn't save region status. Try again.");
      });
    },
    [tick, toggleRegionVisited],
  );

  const clearMapFocus = useCallback(() => {
    setFocusTarget(null);
    exitRegionMode();
  }, [exitRegionMode]);

  useFocusEffect(
    useCallback(() => {
      if (throughYear && loadState === "ready") {
        closeCountryList();
        setHidden(false);
        clearMapFocus();
        mapRef.current?.reset();
        setActiveTimelineYear(Number(throughYear));
        router.setParams({ throughYear: undefined });
      } else if (typeof mapCountry === "string" && getCountryByCode(mapCountry)) {
        showOnMap(mapCountry, exploreRegions === "1");
        router.setParams({ mapCountry: undefined, exploreRegions: undefined });
      }
    }, [clearMapFocus, closeCountryList, exploreRegions, loadState, mapCountry, router, showOnMap, throughYear]),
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
    ? (regionStatuses[lastTappedRegion.code] ?? "unmarked")
    : "unmarked";

  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={[styles.screen, { backgroundColor: isBrowsing ? colors.background : colors.mapOcean }]}
    >
      {loadState !== "ready" || !isThemeHydrated ? (
        <CountryStatusLoadState />
      ) : (
        <View style={styles.screen}>
          <View
            accessibilityElementsHidden={isBrowsing}
            importantForAccessibility={isBrowsing ? "no-hide-descendants" : "auto"}
            pointerEvents={isBrowsing ? "none" : "auto"}
            style={styles.screen}
          >
            {globe ? (
              <Globe
                hidden={hidden}
                statuses={displayedStatuses}
                home={book.home && effectiveTimelineYear === null ? homeCountry : null}
                onPress={selectMapCountry}
              />
            ) : (
              <WorldMap
                showLabels={book.labels}
                showResetButton={!hidden}
                showZoomControls={!hidden}
                ref={mapRef}
                activeRegionCountryCode={activeRegionCountryCode}
                focusTarget={focusTarget}
                homeCountry={book.home && effectiveTimelineYear === null ? homeCountry : null}
                immersive
                onCountryPress={selectMapCountry}
                onRegionPress={handleRegionPress}
                onReset={clearMapFocus}
                regionStatuses={visibleRegions}
                selectedCode={selectedCode ?? focusTarget?.code ?? null}
                statuses={displayedStatuses}
              />
            )}
            {!activeRegionCountry && (
              <View style={{ position: "absolute", left: 16, top: hidden ? 16 : 74, gap: 8 }}>
                {!hidden && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={globe ? "Flat map" : "3D globe"}
                    onPress={() => {
                      tick();
                      setGlobe(!globe);
                      clearMapFocus();
                    }}
                    style={[
                      styles.searchButton,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        width: 46,
                        paddingHorizontal: 0,
                        justifyContent: "center",
                      },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={globe ? "map-outline" : "earth"}
                      size={22}
                      color={colors.primary}
                    />
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={hidden ? "Show controls" : "Hide controls"}
                  onPress={() => setHidden(!hidden)}
                  style={[
                    styles.searchButton,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      width: 46,
                      paddingHorizontal: 0,
                      justifyContent: "center",
                      opacity: hidden ? 0.65 : 1,
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={hidden ? "fullscreen-exit" : "fullscreen"}
                    size={22}
                    color={colors.primary}
                  />
                </Pressable>
              </View>
            )}
            {!hidden && (
              <>
                {activeRegionCountry && activeRegionCounts && activeDivisionLabel ? (
                  <View style={styles.regionTopBar}>
                    <Pressable
                      accessibilityLabel="Exit region mode"
                      accessibilityRole="button"
                      onPress={exitRegionMode}
                      style={[styles.regionPill, { backgroundColor: colors.surface, borderColor: colors.border }]}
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
                  <View style={styles.topLeftActions}>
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
                    {visitYears.length > 0 ? (
                      <Pressable
                        accessibilityLabel={
                          effectiveTimelineYear !== null
                            ? `Exit year filter (${effectiveTimelineYear})`
                            : "Filter map by visit year"
                        }
                        accessibilityRole="button"
                        accessibilityState={{ selected: effectiveTimelineYear !== null }}
                        onPress={() =>
                          setActiveTimelineYear((current) =>
                            current !== null ? null : (visitYears[visitYears.length - 1] ?? null),
                          )
                        }
                        style={[
                          styles.searchButton,
                          {
                            backgroundColor: effectiveTimelineYear !== null ? colors.primarySoft : colors.surface,
                            borderColor: effectiveTimelineYear !== null ? colors.primary : colors.border,
                          },
                        ]}
                      >
                        <MaterialCommunityIcons
                          color={effectiveTimelineYear !== null ? colors.primary : colors.text}
                          name="calendar-clock"
                          size={19}
                        />
                        <Text
                          style={{
                            color: effectiveTimelineYear !== null ? colors.primary : colors.text,
                            fontWeight: "600",
                          }}
                        >
                          {effectiveTimelineYear !== null ? String(effectiveTimelineYear) : "Years"}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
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
                          <Text
                            style={[
                              styles.regionSelectionStatus,
                              { color: regionSaveError ? colors.warning : colors.textMuted },
                            ]}
                          >
                            {regionSaveError ??
                              `${lastTappedRegion.type} · ${getCountryStatusLabel(lastTappedRegionStatus)}`}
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
                ) : effectiveTimelineYear !== null ? (
                  <View style={styles.regionBottomBar}>
                    <View
                      style={[styles.timelineBar, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    >
                      <Pressable
                        accessibilityLabel="Previous year"
                        accessibilityRole="button"
                        disabled={visitYears.indexOf(effectiveTimelineYear) <= 0}
                        onPress={() => {
                          const index = visitYears.indexOf(effectiveTimelineYear);
                          if (index > 0) {
                            setActiveTimelineYear(visitYears[index - 1]);
                          }
                        }}
                        style={[
                          styles.timelineStepButton,
                          {
                            backgroundColor: colors.cardAlt,
                            borderColor: colors.border,
                            opacity: visitYears.indexOf(effectiveTimelineYear) <= 0 ? 0.4 : 1,
                          },
                        ]}
                      >
                        <MaterialCommunityIcons color={colors.text} name="chevron-left" size={20} />
                      </Pressable>
                      {visitYears.length > 1 && (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={playing ? "Pause history" : "Play history"}
                          onPress={() => {
                            if (!playing && effectiveTimelineYear === visitYears[visitYears.length - 1])
                              setActiveTimelineYear(visitYears[0]);
                            play(!playing);
                          }}
                          style={{ paddingVertical: 8 }}
                        >
                          <MaterialCommunityIcons
                            name={playing ? "pause-circle" : "play-circle"}
                            color={colors.primary}
                            size={30}
                          />
                        </Pressable>
                      )}
                      <View style={styles.timelineCenter}>
                        <Text style={[styles.timelineYearText, { color: colors.text }]}>
                          Up to {effectiveTimelineYear}
                        </Text>
                        <Text style={[styles.timelineCountText, { color: colors.textMuted }]}>
                          {timelineVisitedCount} {timelineVisitedCount === 1 ? "destination" : "destinations"}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityLabel="Next year"
                        accessibilityRole="button"
                        disabled={visitYears.indexOf(effectiveTimelineYear) >= visitYears.length - 1}
                        onPress={() => {
                          const index = visitYears.indexOf(effectiveTimelineYear);
                          if (index >= 0 && index < visitYears.length - 1) {
                            setActiveTimelineYear(visitYears[index + 1]);
                          }
                        }}
                        style={[
                          styles.timelineStepButton,
                          {
                            backgroundColor: colors.cardAlt,
                            borderColor: colors.border,
                            opacity: visitYears.indexOf(effectiveTimelineYear) >= visitYears.length - 1 ? 0.4 : 1,
                          },
                        ]}
                      >
                        <MaterialCommunityIcons color={colors.text} name="chevron-right" size={20} />
                      </Pressable>
                      <Pressable
                        accessibilityLabel="Show all time"
                        accessibilityRole="button"
                        onPress={() => setActiveTimelineYear(null)}
                        style={[
                          styles.timelineAllButton,
                          { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                        ]}
                      >
                        <Text style={{ color: colors.primary, fontSize: 13, fontWeight: "700" }}>All</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <View pointerEvents="box-none" style={styles.legend}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.navigate("/passport")}
                      style={[styles.summary, { backgroundColor: colors.surface, borderColor: colors.border }]}
                    >
                      <MaterialCommunityIcons name="passport" size={24} color={colors.primary} />
                      <View style={{ flex: 1, gap: 6 }}>
                        <Text style={{ fontWeight: "700", color: colors.text }}>
                          {stats.visitedCount} visited ·{" "}
                          {goal
                            ? `Goal of ${goal}`
                            : `${formatPercentage(stats.visitedPercentage)} of destinations`}
                        </Text>
                        <View style={{ height: 5, borderRadius: 5, backgroundColor: colors.border }}>
                          <View
                            style={{
                              height: 5,
                              borderRadius: 5,
                              backgroundColor: colors.success,
                              width: `${Math.min(100, (stats.visitedCount / (goal ?? stats.totalCountries)) * 100)}%`,
                            }}
                          />
                        </View>
                      </View>
                      <MaterialCommunityIcons name="chevron-right" size={20} color={colors.primary} />
                    </Pressable>
                    {book.legend && (
                      <MapLegend
                        showWishlist={book.wishlist}
                        showHome={book.home && Boolean(homeCountry)}
                        showLived={hasLived}
                        showTransited={hasTransited}
                      />
                    )}
                  </View>
                )}
              </>
            )}
          </View>

          {isBrowsing ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}>
              <CountryList
                onBack={closeCountryList}
                onCountryPress={setSelectedCode}
                regionStatuses={regionStatuses}
                statuses={statuses}
                visitDates={visitDates}
              />
            </View>
          ) : null}

          {selectedCountry ? (
            <CountryInfoSheet
              key={selectedCountry.code}
              country={selectedCountry}
              onClose={() => setSelectedCode(null)}
              onExploreRegionsOnMap={
                hasRegionPolygons(selectedCountry.code) ? () => showOnMap(selectedCountry.code, true) : undefined
              }
              onManageRegions={() => {
                const code = selectedCountry.code;
                setSelectedCode(null);
                router.push({ pathname: "/country/[code]", params: { code } });
              }}
              onSelectStatus={(status) => setCountryStatus(selectedCountry.code, status)}
              onShowOnMap={() => showOnMap(selectedCountry.code, false)}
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
  topLeftActions: {
    flexDirection: "row",
    gap: 8,
    left: 16,
    position: "absolute",
    top: 20,
  },
  searchButton: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  timelineBar: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    maxWidth: 420,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: "100%",
  },
  timelineStepButton: {
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  timelineCenter: {
    alignItems: "center",
    flex: 1,
  },
  timelineYearText: {
    fontSize: 15,
    fontWeight: "700",
  },
  timelineCountText: {
    fontSize: 12,
    fontWeight: "600",
  },
  timelineAllButton: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 12,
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
  summary: {
    width: "100%",
    maxWidth: 390,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  legend: {
    gap: 6,
    alignItems: "center",
    bottom: 14,
    left: 12,
    position: "absolute",
    right: 12,
  },
});
