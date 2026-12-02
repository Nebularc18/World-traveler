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
  const { statuses, loadState } = useCountryStatuses();
  const stats = useMemo(() => calculateTravelStats(countries, statuses), [statuses]);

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
            Coverage is calculated from the local ISO-based tracking dataset with Antarctica included.
          </Text>
        </View>

        <View style={styles.grid}>
          <StatCard
            detail={`${formatPercentage(stats.visitedPercentage)} of tracked countries`}
            label="Visited"
            onPress={() => router.push({ pathname: "/countries", params: { filter: "visited" } })}
            value={String(stats.visitedCount)}
          />
          <StatCard
            detail={`${formatPercentage(stats.wishlistedPercentage)} of tracked countries`}
            label="Wishlist"
            onPress={() => router.push({ pathname: "/countries", params: { filter: "wishlisted" } })}
            value={String(stats.wishlistedCount)}
          />
          <StatCard
            detail={`${formatPercentage(stats.visitedContinentPercentage)} of continents covered`}
            label="Visited continents"
            value={`${stats.visitedContinentCount}/${stats.totalContinents}`}
          />
          <StatCard
            detail={`${formatPercentage(stats.wishlistedContinentPercentage)} of continents represented`}
            label="Wishlist continents"
            value={`${stats.wishlistedContinentCount}/${stats.totalContinents}`}
          />
        </View>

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
                onPress={() => router.push({ pathname: "/countries", params: { continent: item.continent } })}
                style={({ pressed }) => [styles.breakdownRow, pressed && styles.pressed]}
              >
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
    gap: 14,
  },
  breakdownRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "space-between",
    minHeight: 44,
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
