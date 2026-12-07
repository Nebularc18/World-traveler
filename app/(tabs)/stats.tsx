import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CountryStatusLoadState } from "../../components/CountryStatusLoadState";
import { StatCard } from "../../components/StatCard";
import { countries } from "../../data/countries";
import { useCountryStatuses } from "../../hooks/useCountryStatuses";
import { useThemePreference } from "../../hooks/useThemePreference";
import { calculateTravelStats, formatPercentage } from "../../utils/stats";

export default function StatsScreen() {
  const router = useRouter();
  const { theme } = useThemePreference();
  const { statuses, regionStatuses, territoryParents, loadState } = useCountryStatuses();
  const stats = useMemo(
    () => calculateTravelStats(countries, statuses, regionStatuses, territoryParents),
    [regionStatuses, statuses, territoryParents],
  );

  if (loadState !== "ready") {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]} edges={["top"]}>
        <CountryStatusLoadState />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: theme.colors.background }]} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Travel stats</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
            {stats.totalCountries} tracked destinations and {stats.totalRegions.toLocaleString()} regions worldwide.
          </Text>
        </View>

        <View style={styles.grid}>
          <StatCard
            detail={`${formatPercentage(stats.visitedPercentage)} of tracked destinations`}
            label="Visited"
            onPress={() => router.push({ pathname: "/countries", params: { filter: "visited", counted: "1" } })}
            value={String(stats.visitedCount)}
          />
          <StatCard
            detail={
              stats.countriesWithVisitedRegions.length > 0
                ? `Across ${stats.countriesWithVisitedRegions.length} ${
                    stats.countriesWithVisitedRegions.length === 1 ? "country" : "countries"
                  }`
                : "Tap any country to pick counties"
            }
            label="Regions visited"
            value={String(stats.visitedRegionCount)}
          />
          <StatCard
            detail={`${formatPercentage(stats.wishlistedPercentage)} of tracked destinations`}
            label="Wishlist"
            onPress={() => router.push({ pathname: "/countries", params: { filter: "wishlisted", counted: "1" } })}
            value={String(stats.wishlistedCount)}
          />
          <StatCard
            detail={`${formatPercentage(stats.visitedContinentPercentage)} of continents covered`}
            label="Visited continents"
            value={`${stats.visitedContinentCount}/${stats.totalContinents}`}
          />
        </View>

        {stats.countriesWithVisitedRegions.length > 0 ? (
          <View
            style={[
              styles.breakdownCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.breakdownTitle, { color: theme.colors.text }]}>Explored regions</Text>
            <View style={styles.breakdownList}>
              {stats.countriesWithVisitedRegions.map((item) => (
                <Pressable
                  accessibilityHint={`Opens ${item.name} ${item.divisionPlural}`}
                  accessibilityRole="button"
                  key={item.code}
                  onPress={() => router.push({ pathname: "/country/[code]", params: { code: item.code } })}
                  style={({ pressed }) => [styles.progressRow, pressed && styles.pressed]}
                >
                  <View style={styles.progressRowHeader}>
                    <View style={styles.breakdownLabelBlock}>
                      <Text style={[styles.breakdownLabel, { color: theme.colors.text }]}>{item.name}</Text>
                      <Text style={[styles.breakdownHint, { color: theme.colors.textMuted }]}>
                        {item.visitedCount} / {item.totalRegions} {item.divisionPlural}
                      </Text>
                    </View>
                    <View style={styles.rowRight}>
                      <Text style={[styles.pctText, { color: theme.colors.primary }]}>
                        {formatPercentage(item.visitedPercentage)}
                      </Text>
                      <MaterialCommunityIcons color={theme.colors.textMuted} name="chevron-right" size={18} />
                    </View>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: theme.colors.cardAlt }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          backgroundColor: theme.colors.mapVisited,
                          width: `${Math.min(100, item.visitedPercentage)}%`,
                        },
                      ]}
                    />
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        <View
          style={[
            styles.breakdownCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Text style={[styles.breakdownTitle, { color: theme.colors.text }]}>By continent</Text>
          <View style={styles.breakdownList}>
            {stats.breakdown.map((item) => (
              <Pressable
                accessibilityHint="Opens the country list for this continent"
                accessibilityRole="button"
                key={item.continent}
                onPress={() => router.push({ pathname: "/countries", params: { continent: item.continent, counted: "1" } })}
                style={({ pressed }) => [styles.progressRow, pressed && styles.pressed]}
              >
                <View style={styles.progressRowHeader}>
                  <View style={styles.breakdownLabelBlock}>
                    <Text style={[styles.breakdownLabel, { color: theme.colors.text }]}>
                      {item.continent}
                    </Text>
                    <Text style={[styles.breakdownHint, { color: theme.colors.textMuted }]}>
                      {item.totalCountries} tracked
                    </Text>
                  </View>
                  <View style={styles.breakdownValueBlock}>
                    <Text style={[styles.breakdownValue, { color: theme.colors.text }]}>
                      {item.visitedCount} visited
                    </Text>
                    <Text style={[styles.breakdownHint, { color: theme.colors.textMuted }]}>
                      {item.wishlistedCount} wishlisted
                    </Text>
                  </View>
                  <MaterialCommunityIcons color={theme.colors.textMuted} name="chevron-right" size={18} />
                </View>
                <View style={[styles.progressTrack, { backgroundColor: theme.colors.cardAlt }]}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: theme.colors.mapVisited,
                        width: `${Math.min(100, item.visitedPercentage)}%`,
                      },
                    ]}
                  />
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: 18,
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
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "space-between",
  },
  breakdownCard: {
    borderRadius: 28,
    borderWidth: 1,
    gap: 18,
    padding: 20,
  },
  breakdownTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  breakdownList: {
    gap: 16,
  },
  progressRow: {
    gap: 8,
  },
  progressRowHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
    minHeight: 40,
  },
  rowRight: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
  },
  pctText: {
    fontSize: 14,
    fontWeight: "700",
  },
  progressTrack: {
    borderRadius: 999,
    height: 6,
    overflow: "hidden",
  },
  progressFill: {
    borderRadius: 999,
    height: "100%",
  },
  pressed: { opacity: 0.7 },
  breakdownLabelBlock: {
    flex: 1,
    gap: 2,
  },
  breakdownLabel: {
    fontSize: 16,
    fontWeight: "700",
  },
  breakdownValueBlock: {
    alignItems: "flex-end",
    gap: 2,
  },
  breakdownValue: {
    fontSize: 15,
    fontWeight: "600",
  },
  breakdownHint: {
    fontSize: 13,
  },
});
