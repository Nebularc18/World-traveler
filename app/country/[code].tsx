import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { memo, useCallback, useDeferredValue, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CountryStatusLoadState } from "../../components/CountryStatusLoadState";
import { getCountryDivisionLabel, getRegionsForCountry, type RegionRecord } from "../../data/regions";
import { useCountryStatuses } from "../../hooks/useCountryStatuses";
import { useThemePreference } from "../../hooks/useThemePreference";
import type { AppTheme, CountryStatus, RegionStatus } from "../../theme/types";
import { getCountryByCode, getCountryFlag } from "../../utils/countryHelpers";
import { normalizeCountrySearch } from "../../utils/countrySearch";
import { countCountryRegions } from "../../utils/regionStatusChange";
import { formatPercentage, percentage } from "../../utils/stats";

type RegionFilter = "all" | RegionStatus;

const REGION_FILTERS: { label: string; value: RegionFilter }[] = [
  { label: "All", value: "all" },
  { label: "Visited", value: "visited" },
  { label: "Wishlist", value: "wishlisted" },
  { label: "Unmarked", value: "unmarked" },
];

const COUNTRY_STATUS_OPTIONS: { label: string; value: CountryStatus }[] = [
  { label: "Visited", value: "visited" },
  { label: "Lived", value: "lived" },
  { label: "Transited", value: "transited" },
  { label: "Wishlist", value: "wishlisted" },
  { label: "Clear", value: "unmarked" },
];

interface RegionChecklistRowProps {
  region: RegionRecord;
  status: RegionStatus;
  theme: AppTheme;
  onToggleVisited: (region: RegionRecord) => void;
  onToggleWishlist: (region: RegionRecord) => void;
}

const RegionChecklistRow = memo(function RegionChecklistRow({
  region,
  status,
  theme,
  onToggleVisited,
  onToggleWishlist,
}: RegionChecklistRowProps) {
  const { colors } = theme;
  const isVisited = status === "visited";
  const isWishlisted = status === "wishlisted";

  return (
    <View
      style={[
        styles.regionRow,
        {
          backgroundColor: isVisited ? colors.successSoft : colors.surface,
          borderColor: isVisited ? colors.success : isWishlisted ? colors.warning : colors.border,
        },
      ]}
    >
      <Pressable
        accessibilityLabel={`${region.name}, ${status}. Tap to toggle visited`}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isVisited }}
        onPress={() => onToggleVisited(region)}
        style={styles.regionMainTap}
      >
        <View
          style={[
            styles.checkbox,
            {
              backgroundColor: isVisited ? colors.mapVisited : "transparent",
              borderColor: isVisited ? colors.mapVisited : colors.borderStrong,
            },
          ]}
        >
          {isVisited ? (
            <MaterialCommunityIcons
              color={theme.isDark ? colors.background : "#FFFFFF"}
              name="check"
              size={16}
            />
          ) : null}
        </View>
        <View style={styles.regionTextBlock}>
          <Text style={[styles.regionName, { color: colors.text }]}>{region.name}</Text>
          <Text style={[styles.regionMeta, { color: colors.textMuted }]}>{region.type}</Text>
        </View>
      </Pressable>

      <Pressable
        accessibilityLabel={
          isWishlisted ? `Remove ${region.name} from wishlist` : `Add ${region.name} to wishlist`
        }
        accessibilityRole="button"
        accessibilityState={{ selected: isWishlisted }}
        onPress={() => onToggleWishlist(region)}
        style={[
          styles.wishlistButton,
          {
            backgroundColor: isWishlisted ? colors.warningSoft : "transparent",
          },
        ]}
      >
        <MaterialCommunityIcons
          color={isWishlisted ? colors.mapWishlisted : colors.textMuted}
          name={isWishlisted ? "bookmark" : "bookmark-outline"}
          size={20}
        />
      </Pressable>
    </View>
  );
});

const regionKeyExtractor = (region: RegionRecord) => region.code;

export default function CountryRegionsScreen() {
  const router = useRouter();
  const { code } = useLocalSearchParams<{ code?: string }>();
  const countryCode = typeof code === "string" ? code.toUpperCase() : "";
  const country = getCountryByCode(countryCode);
  const { isHydrated, theme } = useThemePreference();
  const { colors } = theme;
  const {
    loadState,
    statuses,
    regionStatuses,
    setCountryStatus,
    setRegionStatus,
    toggleRegionVisited,
    setAllCountryRegionsStatus,
  } = useCountryStatuses();

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [filter, setFilter] = useState<RegionFilter>("all");
  const pendingRegionCodesRef = useRef<Set<string>>(new Set());
  const regionStatusesRef = useRef(regionStatuses);
  regionStatusesRef.current = regionStatuses;
  const [confirmBulkAction, setConfirmBulkAction] = useState<"visited" | "unmarked" | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const regions = useMemo(() => (country ? getRegionsForCountry(country.code) : []), [country]);
  const divisionLabel = useMemo(
    () => (country ? getCountryDivisionLabel(country.code) : { singular: "Region", plural: "Regions" }),
    [country],
  );
  const counts = useMemo(
    () => (country ? countCountryRegions(regionStatuses, country.code) : { visited: 0, wishlisted: 0, total: 0 }),
    [country, regionStatuses],
  );
  const visitedPct = percentage(counts.visited, counts.total);
  const countryStatus: CountryStatus = country ? statuses[country.code] ?? "unmarked" : "unmarked";

  const searchableRegions = useMemo(
    () =>
      regions.map((region) => ({
        region,
        normalizedName: normalizeCountrySearch(region.name),
        normalizedCode: normalizeCountrySearch(region.code),
      })),
    [regions],
  );

  const normalizedQuery = normalizeCountrySearch(deferredQuery);
  const filteredRegions = useMemo(() => {
    const matched: RegionRecord[] = [];
    for (const entry of searchableRegions) {
      const status = regionStatuses[entry.region.code] ?? "unmarked";
      if (filter !== "all" && status !== filter) {
        continue;
      }
      if (
        normalizedQuery &&
        !entry.normalizedName.includes(normalizedQuery) &&
        !entry.normalizedCode.includes(normalizedQuery)
      ) {
        continue;
      }
      matched.push(entry.region);
    }
    return matched;
  }, [filter, normalizedQuery, regionStatuses, searchableRegions]);

  function goBack() {
    Keyboard.dismiss();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  async function handleSelectCountryStatus(nextStatus: CountryStatus) {
    if (!country || nextStatus === countryStatus) {
      return;
    }
    setSaveError(null);
    setConfirmBulkAction(null);
    try {
      await setCountryStatus(country.code, nextStatus);
    } catch {
      setSaveError("Couldn't save country status. Try again.");
    }
  }

  const runRegionAction = useCallback(async (regionCode: string, action: () => Promise<void>) => {
    if (pendingRegionCodesRef.current.has(regionCode)) {
      return;
    }
    setSaveError(null);
    setConfirmBulkAction(null);
    pendingRegionCodesRef.current.add(regionCode);
    try {
      await action();
    } catch {
      setSaveError("Couldn't save region status. Try again.");
    } finally {
      pendingRegionCodesRef.current.delete(regionCode);
    }
  }, []);

  const handleToggleVisited = useCallback(
    (region: RegionRecord) => {
      void runRegionAction(region.code, () => toggleRegionVisited(region.code));
    },
    [runRegionAction, toggleRegionVisited],
  );

  const handleToggleWishlist = useCallback(
    (region: RegionRecord) => {
      void runRegionAction(region.code, () => {
        const current = regionStatusesRef.current[region.code] ?? "unmarked";
        return setRegionStatus(region.code, current === "wishlisted" ? "unmarked" : "wishlisted");
      });
    },
    [runRegionAction, setRegionStatus],
  );

  const renderRegionItem = useCallback(
    ({ item }: { item: RegionRecord }) => (
      <RegionChecklistRow
        onToggleVisited={handleToggleVisited}
        onToggleWishlist={handleToggleWishlist}
        region={item}
        status={regionStatuses[item.code] ?? "unmarked"}
        theme={theme}
      />
    ),
    [handleToggleVisited, handleToggleWishlist, regionStatuses, theme],
  );

  async function handleBulkAction(action: "visited" | "unmarked") {
    if (!country) {
      return;
    }
    if (confirmBulkAction !== action) {
      setConfirmBulkAction(action);
      setSaveError(null);
      return;
    }
    setConfirmBulkAction(null);
    setSaveError(null);
    try {
      await setAllCountryRegionsStatus(country.code, action);
    } catch {
      setSaveError("Couldn't update regions. Try again.");
    }
  }

  if (loadState !== "ready" || !isHydrated) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
        <CountryStatusLoadState onBack={goBack} />
      </SafeAreaView>
    );
  }

  if (!country) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={styles.missingContainer}>
          <Text style={[styles.title, { color: colors.text }]}>Country not found</Text>
          <Pressable
            accessibilityRole="button"
            onPress={goBack}
            style={[styles.pillButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={{ color: colors.text, fontWeight: "600" }}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const pluralLower = divisionLabel.plural.toLowerCase();
  const flag = getCountryFlag(country.code);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Go back"
            accessibilityRole="button"
            onPress={goBack}
            style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <MaterialCommunityIcons color={colors.text} name="arrow-left" size={22} />
          </Pressable>
          <View style={styles.headerTitleBlock}>
            <Text accessibilityRole="header" numberOfLines={1} style={[styles.title, { color: colors.text }]}>
              {flag ? `${flag} ` : ""}{country.name}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {country.continent}
              {counts.total > 0 ? ` · ${counts.visited}/${counts.total} ${pluralLower}` : ""}
            </Text>
          </View>
          {Platform.OS !== "web" && counts.total > 0 ? (
            <Pressable
              accessibilityLabel={`Explore ${country.name} ${pluralLower} on map`}
              accessibilityRole="button"
              onPress={() => {
                Keyboard.dismiss();
                router.dismissTo({
                  pathname: "/",
                  params: { mapCountry: country.code, exploreRegions: "1" },
                });
              }}
              style={[styles.mapButton, { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}
            >
              <MaterialCommunityIcons color={colors.primary} name="map-outline" size={18} />
              <Text style={[styles.mapButtonText, { color: colors.primary }]}>Map</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={[styles.statusRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {COUNTRY_STATUS_OPTIONS.map((option) => {
            const selected = countryStatus === option.value;
            const activeBg =
              option.value === "lived"
                ? colors.livedSoft
                : option.value === "visited"
                  ? colors.successSoft
                  : option.value === "transited"
                    ? colors.transitedSoft
                    : option.value === "wishlisted"
                      ? colors.warningSoft
                      : colors.cardAlt;
            const activeBorder =
              option.value === "lived"
                ? colors.lived
                : option.value === "visited"
                  ? colors.success
                  : option.value === "transited"
                    ? colors.transited
                    : option.value === "wishlisted"
                      ? colors.warning
                      : colors.borderStrong;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                disabled={selected}
                key={option.value}
                onPress={() => void handleSelectCountryStatus(option.value)}
                style={[
                  styles.statusSegment,
                  selected && { backgroundColor: activeBg, borderColor: activeBorder, borderWidth: 1 },
                ]}
              >
                <Text
                  style={[
                    styles.statusSegmentText,
                    { color: selected ? colors.text : colors.textMuted },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {counts.total > 0 ? (
          <>
            <View style={[styles.progressCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.progressHeader}>
                <Text style={[styles.progressLabel, { color: colors.text }]}>
                  {counts.visited} of {counts.total} {pluralLower} visited
                </Text>
                <Text style={[styles.progressPct, { color: colors.primary }]}>
                  {formatPercentage(visitedPct)}
                </Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: colors.cardAlt }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      backgroundColor: colors.mapVisited,
                      width: `${Math.min(100, visitedPct)}%`,
                    },
                  ]}
                />
              </View>
              <View style={styles.bulkActions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={counts.visited === counts.total}
                  onPress={() => void handleBulkAction("visited")}
                  style={({ pressed }) => [
                    styles.bulkButton,
                    {
                      backgroundColor: confirmBulkAction === "visited" ? colors.successSoft : colors.cardAlt,
                      borderColor: confirmBulkAction === "visited" ? colors.success : colors.border,
                      opacity: counts.visited === counts.total || pressed ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.bulkButtonText, { color: colors.text }]}>
                    {confirmBulkAction === "visited" ? "Confirm mark all?" : "Mark all visited"}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={counts.visited === 0 && counts.wishlisted === 0}
                  onPress={() => void handleBulkAction("unmarked")}
                  style={({ pressed }) => [
                    styles.bulkButton,
                    {
                      backgroundColor: confirmBulkAction === "unmarked" ? colors.warningSoft : colors.cardAlt,
                      borderColor: confirmBulkAction === "unmarked" ? colors.warning : colors.border,
                      opacity: (counts.visited === 0 && counts.wishlisted === 0) || pressed ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.bulkButtonText, { color: colors.text }]}>
                    {confirmBulkAction === "unmarked" ? `Confirm clear?` : `Clear ${pluralLower}`}
                  </Text>
                </Pressable>
                {confirmBulkAction ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setConfirmBulkAction(null)}
                    style={[
                      styles.cancelBulkButton,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.bulkButtonText, { color: colors.textMuted }]}>Cancel</Text>
                  </Pressable>
                ) : null}
              </View>
              {saveError ? (
                <Text accessibilityRole="alert" style={{ color: colors.warning, fontSize: 13, fontWeight: "600" }}>
                  {saveError}
                </Text>
              ) : null}
            </View>

            <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <MaterialCommunityIcons color={colors.textMuted} name="magnify" size={20} />
              <TextInput
                accessibilityLabel={`Search ${pluralLower}`}
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setQuery}
                placeholder={`Search ${pluralLower}…`}
                placeholderTextColor={colors.textMuted}
                returnKeyType="search"
                style={[styles.input, { color: colors.text }]}
                value={query}
              />
              {query ? (
                <Pressable
                  accessibilityLabel="Clear search"
                  accessibilityRole="button"
                  onPress={() => setQuery("")}
                  style={styles.clearButton}
                >
                  <MaterialCommunityIcons color={colors.textMuted} name="close" size={18} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.filters}>
              {REGION_FILTERS.map(({ label, value }) => {
                const selected = filter === value;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={value}
                    onPress={() => setFilter(value)}
                    style={[
                      styles.filter,
                      {
                        backgroundColor: selected ? colors.primarySoft : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: colors.text, fontSize: 13, fontWeight: selected ? "700" : "500" }}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <FlatList
              contentContainerStyle={styles.listContent}
              data={filteredRegions}
              initialNumToRender={16}
              keyboardShouldPersistTaps="handled"
              keyExtractor={regionKeyExtractor}
              ListEmptyComponent={
                <Text style={[styles.empty, { color: colors.textMuted }]}>
                  {query ? `No ${pluralLower} match "${query}".` : `No ${pluralLower} in this filter yet.`}
                </Text>
              }
              maxToRenderPerBatch={16}
              removeClippedSubviews
              renderItem={renderRegionItem}
              windowSize={7}
            />
          </>
        ) : (
          <View style={[styles.progressCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.empty, { color: colors.textMuted }]}>
              {country.name} does not have separate administrative regions tracked in this dataset.
            </Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: {
    alignSelf: "center",
    flex: 1,
    gap: 12,
    maxWidth: 720,
    paddingHorizontal: 16,
    paddingTop: 12,
    width: "100%",
  },
  missingContainer: {
    alignItems: "center",
    flex: 1,
    gap: 16,
    justifyContent: "center",
    padding: 24,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: 12,
  },
  backButton: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  headerTitleBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 14,
  },
  mapButton: {
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 12,
  },
  mapButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },
  statusRow: {
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    padding: 4,
  },
  statusSegment: {
    alignItems: "center",
    borderRadius: 12,
    flexGrow: 1,
    justifyContent: "center",
    minHeight: 36,
    minWidth: "18%",
    paddingHorizontal: 6,
  },
  statusSegmentText: {
    fontSize: 14,
    fontWeight: "600",
  },
  progressCard: {
    borderRadius: 20,
    borderWidth: 1,
    gap: 10,
    padding: 14,
  },
  progressHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  progressLabel: {
    fontSize: 15,
    fontWeight: "700",
  },
  progressPct: {
    fontSize: 15,
    fontWeight: "800",
  },
  progressTrack: {
    borderRadius: 999,
    height: 8,
    overflow: "hidden",
  },
  progressFill: {
    borderRadius: 999,
    height: "100%",
  },
  bulkActions: {
    flexDirection: "row",
    gap: 8,
  },
  bulkButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 10,
  },
  bulkButtonText: {
    fontSize: 13,
    fontWeight: "600",
  },
  cancelBulkButton: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 10,
  },
  search: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    paddingLeft: 12,
    paddingRight: 4,
  },
  input: {
    flex: 1,
    fontSize: 15,
    minHeight: 44,
    paddingVertical: 6,
  },
  clearButton: {
    alignItems: "center",
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  filters: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filter: {
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 12,
  },
  listContent: {
    gap: 8,
    paddingBottom: 24,
  },
  empty: {
    paddingVertical: 20,
    textAlign: "center",
  },
  regionRow: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 56,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 8,
  },
  regionMainTap: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: 12,
  },
  checkbox: {
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 2,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  regionTextBlock: {
    flex: 1,
    gap: 2,
  },
  regionName: {
    fontSize: 16,
    fontWeight: "600",
  },
  regionMeta: {
    fontSize: 12,
  },
  wishlistButton: {
    alignItems: "center",
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  pillButton: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
