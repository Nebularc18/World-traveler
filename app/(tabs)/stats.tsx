import {YearReview} from "../../components/TravelStories";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CountryStatusLoadState } from "../../components/CountryStatusLoadState";
import { StatCard } from "../../components/StatCard";
import { countries } from "../../data/countries";
import { useCountryStatuses } from "../../hooks/useCountryStatuses";
import { useThemePreference } from "../../hooks/useThemePreference";
import { getCountryFlag } from "../../utils/countryHelpers";
import { calculateTravelStats, formatAreaKm2, formatPercentage } from "../../utils/stats";
import { calculateVisitTimeline } from "../../utils/visitTimeline";

const INITIAL_TIMELINE_COUNT = 8;

export default function StatsScreen() {
  const router = useRouter();
  const { theme } = useThemePreference();
  const { statuses, regionStatuses, visitDates, territoryParents, loadState } = useCountryStatuses();
  const [showAllTimeline, setShowAllTimeline] = useState(false);

  const stats = useMemo(
    () => calculateTravelStats(countries, statuses, regionStatuses, territoryParents),
    [regionStatuses, statuses, territoryParents],
  );
  const timeline = useMemo(
    () => calculateVisitTimeline(countries, statuses, visitDates),
    [statuses, visitDates],
  );
  const maxYearVisits = useMemo(
    () => timeline.years.reduce((max, item) => Math.max(max, item.totalVisits), 0),
    [timeline.years],
  );
  const visibleTimelineVisits = showAllTimeline
    ? timeline.recentVisits
    : timeline.recentVisits.slice(0, INITIAL_TIMELINE_COUNT);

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
          <Text style={[styles.title, { color: theme.colors.text }]}>Insights</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
            {stats.totalCountries} tracked destinations and {stats.totalRegions.toLocaleString()} regions worldwide.
          </Text>
        </View>

        <YearReview/>
        <View style={styles.grid}>
          <StatCard
            detail={`${formatPercentage(stats.visitedPercentage)} of tracked destinations`}
            label="Visited"
            onPress={() => router.push({ pathname: "/countries", params: { filter: "visited", counted: "1" } })}
            value={String(stats.visitedCount)}
          />
          <StatCard
            detail={`${formatAreaKm2(stats.visitedAreaKm2)} of ${formatAreaKm2(stats.totalAreaKm2)}`}
            label="World area"
            value={formatPercentage(stats.visitedAreaPercentage)}
          />
          <StatCard
            detail={
              stats.countriesWithVisitedRegions.length > 0
                ? `Across ${stats.countriesWithVisitedRegions.length} ${
                    stats.countriesWithVisitedRegions.length === 1 ? "country" : "countries"
                  }`
                : "Tap any country to pick regions"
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
          {stats.livedCount > 0 ? (
            <StatCard
              detail="Included in visited total"
              label="Lived"
              onPress={() => router.push({ pathname: "/countries", params: { filter: "lived", counted: "1" } })}
              value={String(stats.livedCount)}
            />
          ) : null}
          {stats.transitedCount > 0 ? (
            <StatCard
              detail="Layovers, excluded from visited"
              label="Transited"
              onPress={() => router.push({ pathname: "/countries", params: { filter: "transited", counted: "1" } })}
              value={String(stats.transitedCount)}
            />
          ) : null}
        </View>

        {timeline.years.length > 0 ? (
          <View
            style={[
              styles.breakdownCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <Text style={[styles.breakdownTitle, { color: theme.colors.text }]}>Visits by year</Text>
              <Text style={[styles.breakdownHint, { color: theme.colors.textMuted }]}>
                {timeline.totalDatedVisits} dated {timeline.totalDatedVisits === 1 ? "visit" : "visits"}
              </Text>
            </View>
            <View style={styles.breakdownList}>
              {timeline.years.map((item) => {
                const barWidth = maxYearVisits > 0 ? (item.totalVisits / maxYearVisits) * 100 : 0;
                return (
                  <View key={item.year} style={styles.progressRow}>
                    <View style={styles.progressRowHeader}>
                      <View style={styles.breakdownLabelBlock}>
                        <Text style={[styles.breakdownLabel, { color: theme.colors.text }]}>{item.year}</Text>
                        <Text style={[styles.breakdownHint, { color: theme.colors.textMuted }]}>
                          {item.newCountries.length > 0
                            ? `${item.newCountries.length} new ${item.newCountries.length === 1 ? "destination" : "destinations"}`
                            : "Return trips"}
                        </Text>
                      </View>
                      <Text style={[styles.breakdownValue, { color: theme.colors.text }]}>
                        {item.countries.length} {item.countries.length === 1 ? "place" : "places"}
                      </Text>
                    </View>
                    <View style={[styles.progressTrack, { backgroundColor: theme.colors.cardAlt }]}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            backgroundColor: theme.colors.primary,
                            width: `${Math.min(100, barWidth)}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>

            {timeline.mostVisited.length > 0 ? (
              <View style={styles.mostVisitedBlock}>
                <Text style={[styles.subSectionTitle, { color: theme.colors.textMuted }]}>Most visited</Text>
                <View style={styles.chipsRow}>
                  {timeline.mostVisited.slice(0, 6).map((item) => {
                    const flag = getCountryFlag(item.code);
                    return (
                      <Pressable
                        accessibilityRole="button"
                        key={item.code}
                        onPress={() => router.push({ pathname: "/country/[code]", params: { code: item.code } })}
                        style={[
                          styles.chip,
                          { backgroundColor: theme.colors.cardAlt, borderColor: theme.colors.border },
                        ]}
                      >
                        <Text style={[styles.chipText, { color: theme.colors.text }]}>
                          {flag ? `${flag} ` : ""}{item.name} · {item.visitCount}×
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {timeline.recentVisits.length > 0 ? (
          <View
            style={[
              styles.breakdownCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Text style={[styles.breakdownTitle, { color: theme.colors.text }]}>Timeline</Text>
            <View style={styles.timelineList}>
              {visibleTimelineVisits.map((visit) => {
                const flag = getCountryFlag(visit.code);
                return (
                  <Pressable
                    accessibilityRole="button"
                    key={`${visit.code}-${visit.date}`}
                    onPress={() => router.push({ pathname: "/country/[code]", params: { code: visit.code } })}
                    style={({ pressed }) => [styles.timelineRow, pressed && styles.pressed]}
                  >
                    <Text style={[styles.timelineDate, { color: theme.colors.textMuted }]}>{visit.date}</Text>
                    <Text numberOfLines={1} style={[styles.timelineName, { color: theme.colors.text }]}>
                      {flag ? `${flag} ` : ""}{visit.name}
                    </Text>
                    {visit.isFirstVisit ? (
                      <View style={[styles.newBadge, { backgroundColor: theme.colors.successSoft }]}>
                        <Text style={[styles.newBadgeText, { color: theme.colors.success }]}>First</Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            {timeline.recentVisits.length > INITIAL_TIMELINE_COUNT ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowAllTimeline((current) => !current)}
                style={[styles.toggleButton, { backgroundColor: theme.colors.cardAlt, borderColor: theme.colors.border }]}
              >
                <Text style={{ color: theme.colors.primary, fontWeight: "600" }}>
                  {showAllTimeline
                    ? "Show fewer"
                    : `Show all ${timeline.recentVisits.length} visits`}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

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
              {stats.countriesWithVisitedRegions.map((item) => {
                const flag = getCountryFlag(item.code);
                return (
                  <Pressable
                    accessibilityHint={`Opens ${item.name} ${item.divisionPlural}`}
                    accessibilityRole="button"
                    key={item.code}
                    onPress={() => router.push({ pathname: "/country/[code]", params: { code: item.code } })}
                    style={({ pressed }) => [styles.progressRow, pressed && styles.pressed]}
                  >
                    <View style={styles.progressRowHeader}>
                      <View style={styles.breakdownLabelBlock}>
                        <Text style={[styles.breakdownLabel, { color: theme.colors.text }]}>
                          {flag ? `${flag} ` : ""}{item.name}
                        </Text>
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
                );
              })}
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
  cardHeaderRow: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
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
  mostVisitedBlock: {
    gap: 8,
  },
  subSectionTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
  },
  timelineList: {
    gap: 10,
  },
  timelineRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 34,
  },
  timelineDate: {
    fontSize: 13,
    fontVariant: ["tabular-nums"],
    fontWeight: "600",
    minWidth: 82,
  },
  timelineName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
  },
  newBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  newBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },
  toggleButton: {
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 14,
  },
});
