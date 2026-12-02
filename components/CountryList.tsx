import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  FlatList,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { countries } from "../data/countries";
import type { ContinentKey } from "../data/continents";
import { useThemePreference } from "../hooks/useThemePreference";
import type { CountryStatus, CountryStatusMap } from "../theme/types";
import { getCountryStatusColor, getCountryStatusLabel } from "../utils/countryHelpers";
import { normalizeCountrySearch, rankCountrySearch } from "../utils/countrySearch";

export type CountryListFilter = "all" | CountryStatus;

const filters: { label: string; value: CountryListFilter }[] = [
  { label: "All", value: "all" },
  { label: "Visited", value: "visited" },
  { label: "Wishlist", value: "wishlisted" },
  { label: "Unmarked", value: "unmarked" },
];

interface CountryListProps {
  continent?: ContinentKey;
  initialFilter?: CountryListFilter;
  onBack?: () => void;
  onCountryPress: (code: string) => void;
  statuses: CountryStatusMap;
}

export function CountryList({ continent, initialFilter = "all", onBack, onCountryPress, statuses }: CountryListProps) {
  const { theme } = useThemePreference();
  const { colors } = theme;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(initialFilter);
  const search = normalizeCountrySearch(query);
  const results = useMemo(() => {
    const matches = countries.flatMap((country) => {
      const status = statuses[country.code] ?? "unmarked";
      if ((continent && country.continent !== continent) || (filter !== "all" && filter !== status)) {
        return [];
      }
      const rank = rankCountrySearch(country, search);
      return rank < 0 ? [] : [{ country, rank }];
    });
    return matches.sort((left, right) => left.rank - right.rank).map(({ country }) => country);
  }, [continent, filter, search, statuses]);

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
          {continent ?? "Countries"}
        </Text>
      </View>

      <View style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <MaterialCommunityIcons color={colors.textMuted} name="magnify" size={22} />
        <TextInput
          accessibilityLabel="Search countries"
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={setQuery}
          placeholder="Search countries"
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

      <View style={styles.filters}>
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
              <Text style={{ color: colors.text }}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        contentContainerStyle={styles.results}
        data={results}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(country) => country.code}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.textMuted }]}>
            {search ? "No countries match your search." : "No countries in this view yet."}
          </Text>
        }
        renderItem={({ item }) => {
          const status = statuses[item.code] ?? "unmarked";
          const label = getCountryStatusLabel(status);
          return (
            <Pressable
              accessibilityLabel={`${item.name}, ${item.continent}, ${label}`}
              accessibilityRole="button"
              onPress={() => {
                Keyboard.dismiss();
                onCountryPress(item.code);
              }}
              style={[styles.country, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <View style={styles.countryName}>
                <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                <Text style={{ color: colors.textMuted }}>{item.continent}</Text>
              </View>
              <View style={styles.status}>
                <View style={[styles.dot, { backgroundColor: getCountryStatusColor(theme, status) }]} />
                <Text style={{ color: colors.textMuted }}>{label}</Text>
              </View>
              <MaterialCommunityIcons color={colors.textMuted} name="chevron-right" size={20} />
            </Pressable>
          );
        }}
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
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  filter: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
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
