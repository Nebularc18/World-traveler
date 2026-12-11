import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
import {
  FlatList,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { countries, type CountryRecord } from "../data/countries";
import type { ContinentKey } from "../data/continents";
import { getCountryDivisionLabel, getRegionsForCountry } from "../data/regions";
import { useThemePreference } from "../hooks/useThemePreference";
import type { AppTheme, CountryStatus, CountryStatusMap, RegionStatusMap } from "../theme/types";
import {
  getCountryFlag,
  getCountryStatusColor,
  getCountryStatusLabel,
  isVisitedStatus,
} from "../utils/countryHelpers";
import { findMatchingRegionName, normalizeCountrySearch, rankCountrySearch } from "../utils/countrySearch";
import { countRegionsByCountry } from "../utils/regionStatusChange";
import type { VisitDates } from "../utils/visitDates";
import { getLatestVisitDate } from "../utils/visitTimeline";

export type CountryListFilter = "all" | CountryStatus;
export type CountryListSort = "name" | "recent" | "regions";

const filters: { label: string; value: CountryListFilter }[] = [
  { label: "All", value: "all" },
  { label: "Visited", value: "visited" },
  { label: "Lived", value: "lived" },
  { label: "Transited", value: "transited" },
  { label: "Wishlist", value: "wishlisted" },
  { label: "Unmarked", value: "unmarked" },
];

const sortOptions: { label: string; value: CountryListSort }[] = [
  { label: "A–Z", value: "name" },
  { label: "Recent", value: "recent" },
  { label: "Regions", value: "regions" },
];

interface CountryListProps {
  catalog?: CountryRecord[];
  continent?: ContinentKey;
  initialFilter?: CountryListFilter;
  onBack?: () => void;
  onCountryPress: (code: string) => void;
  statuses: CountryStatusMap;
  regionStatuses?: RegionStatusMap;
  visitDates?: VisitDates;
}

interface CountryListItem {
  country: CountryRecord;
  rank: number;
  status: CountryStatus;
  matchedRegion: string | null;
  latestVisit: string | null;
  visitedRegions: number;
  totalRegions: number;
}

interface CountryListRowProps {
  country: CountryRecord;
  status: CountryStatus;
  matchedRegion: string | null;
  latestVisit: string | null;
  visitedRegions: number;
  totalRegions: number;
  theme: AppTheme;
  onPress: (code: string) => void;
}

const CountryListRow = memo(function CountryListRow({
  country,
  status,
  matchedRegion,
  latestVisit,
  visitedRegions,
  totalRegions,
  theme,
  onPress,
}: CountryListRowProps) {
  const { colors } = theme;
  const label = getCountryStatusLabel(status);
  const flag = getCountryFlag(country.code);
  const subtitleParts = [country.continent as string];
  if (latestVisit) {
    subtitleParts.push(latestVisit.slice(0, 4));
  }
  if (visitedRegions > 0) {
    const divisionLabel = getCountryDivisionLabel(country.code);
    subtitleParts.push(`${visitedRegions}/${totalRegions} ${divisionLabel.plural.toLowerCase()}`);
  }
  if (matchedRegion) {
    subtitleParts.push(`Includes ${matchedRegion}`);
  }

  return (
    <Pressable
      accessibilityLabel={`${country.name}, ${subtitleParts.join(", ")}, ${label}`}
      accessibilityRole="button"
      onPress={() => {
        Keyboard.dismiss();
        onPress(country.code);
      }}
      style={[styles.country, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.countryName}>
        <Text style={[styles.name, { color: colors.text }]}>
          {flag ? `${flag} ` : ""}{country.name}
        </Text>
        <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: 13 }}>
          {subtitleParts.join(" · ")}
        </Text>
      </View>
      <View style={styles.status}>
        <View style={[styles.dot, { backgroundColor: getCountryStatusColor(theme, status) }]} />
        <Text style={{ color: colors.textMuted }}>{label}</Text>
      </View>
      <MaterialCommunityIcons color={colors.textMuted} name="chevron-right" size={20} />
    </Pressable>
  );
});

const keyExtractor = (item: CountryListItem) => item.country.code;

export function CountryList({
  catalog = countries,
  continent,
  initialFilter = "all",
  onBack,
  onCountryPress,
  statuses,
  regionStatuses = {},
  visitDates = {},
}: CountryListProps) {
  const { theme } = useThemePreference();
  const { colors } = theme;
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [filter, setFilter] = useState(initialFilter);
  const [sortBy, setSortBy] = useState<CountryListSort>("name");
  const search = normalizeCountrySearch(deferredQuery);
  const regionCountsByCountry = useMemo(
    () => countRegionsByCountry(regionStatuses),
    [regionStatuses],
  );
  const results = useMemo(() => {
    const matches: CountryListItem[] = [];
    for (const country of catalog) {
      const status = statuses[country.code] ?? "unmarked";
      const filterMatches =
        filter === "all" ||
        (filter === "visited" ? isVisitedStatus(status) : filter === status);
      if ((continent && country.continent !== continent) || !filterMatches) {
        continue;
      }
      const rank = rankCountrySearch(country, search);
      if (rank < 0) {
        continue;
      }
      const matchedRegion = rank === 2 ? findMatchingRegionName(country.code, search) : null;
      const latestVisit = getLatestVisitDate(visitDates, country.code);
      const visitedRegions = regionCountsByCountry.get(country.code)?.visited ?? 0;
      const totalRegions = visitedRegions > 0 ? getRegionsForCountry(country.code).length : 0;
      matches.push({ country, rank, status, matchedRegion, latestVisit, visitedRegions, totalRegions });
    }
    return matches.sort((left, right) => {
      if (left.rank !== right.rank) {
        return left.rank - right.rank;
      }
      if (sortBy === "recent") {
        const leftDate = left.latestVisit ?? "";
        const rightDate = right.latestVisit ?? "";
        if (leftDate !== rightDate) {
          return rightDate.localeCompare(leftDate);
        }
      } else if (sortBy === "regions") {
        if (left.visitedRegions !== right.visitedRegions) {
          return right.visitedRegions - left.visitedRegions;
        }
      }
      return left.country.name.localeCompare(right.country.name);
    });
  }, [catalog, continent, filter, regionCountsByCountry, search, sortBy, statuses, visitDates]);

  const renderItem = useCallback(
    ({ item }: { item: CountryListItem }) => (
      <CountryListRow
        country={item.country}
        latestVisit={item.latestVisit}
        matchedRegion={item.matchedRegion}
        onPress={onCountryPress}
        status={item.status}
        theme={theme}
        totalRegions={item.totalRegions}
        visitedRegions={item.visitedRegions}
      />
    ),
    [onCountryPress, theme],
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        {onBack ? (
          <Pressable
            accessibilityLabel="Go back"
            accessibilityRole="button"
            onPress={onBack}
            style={[styles.backButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <MaterialCommunityIcons color={colors.text} name="arrow-left" size={22} />
          </Pressable>
        ) : null}
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
          {continent ?? "Countries and territories"}
        </Text>
      </View>

      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <MaterialCommunityIcons color={colors.textMuted} name="magnify" size={22} />
        <TextInput
          accessibilityLabel="Search countries or regions"
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={setQuery}
          placeholder="Search countries or regions"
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
            <MaterialCommunityIcons color={colors.textMuted} name="close" size={20} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={styles.filters}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtersScroll}
      >
        {filters.map(({ label, value }) => {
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
              <Text style={{ color: colors.text, fontWeight: selected ? "700" : "500" }}>{label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.sortRow}>
        <Text style={[styles.sortLabel, { color: colors.textMuted }]}>Sort:</Text>
        {sortOptions.map(({ label, value }) => {
          const selected = sortBy === value;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={value}
              onPress={() => setSortBy(value)}
              style={[
                styles.sortChip,
                {
                  backgroundColor: selected ? colors.primarySoft : colors.surface,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: selected ? colors.primary : colors.textMuted, fontSize: 13, fontWeight: "600" }}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        contentContainerStyle={styles.results}
        data={results}
        initialNumToRender={16}
        keyboardShouldPersistTaps="handled"
        keyExtractor={keyExtractor}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.textMuted }]}>
            {search ? "No countries or regions match your search." : "No countries in this view yet."}
          </Text>
        }
        maxToRenderPerBatch={16}
        removeClippedSubviews
        renderItem={renderItem}
        windowSize={7}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "center",
    flex: 1,
    gap: 12,
    maxWidth: 720,
    paddingHorizontal: 16,
    paddingTop: 16,
    width: "100%",
  },
  header: { alignItems: "center", flexDirection: "row", gap: 12 },
  title: { fontSize: 28, fontWeight: "800" },
  backButton: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  search: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    paddingLeft: 12,
    paddingRight: 4,
  },
  input: { flex: 1, fontSize: 16, minHeight: 48, paddingVertical: 8 },
  clearButton: { alignItems: "center", justifyContent: "center", minHeight: 44, width: 44 },
  filtersScroll: { flexGrow: 0, flexShrink: 0 },
  filters: { alignItems: "center", flexDirection: "row", gap: 8, paddingVertical: 2 },
  filter: {
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 12,
  },
  sortRow: { alignItems: "center", flexDirection: "row", gap: 6 },
  sortLabel: { fontSize: 13, fontWeight: "600", marginRight: 2 },
  sortChip: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 32,
    paddingHorizontal: 10,
  },
  results: { gap: 8, paddingBottom: 16 },
  empty: { paddingVertical: 20, textAlign: "center" },
  country: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 64,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  countryName: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: "600" },
  status: { alignItems: "center", flexDirection: "row", flexShrink: 1, gap: 6 },
  dot: { borderRadius: 5, height: 10, width: 10 },
});
