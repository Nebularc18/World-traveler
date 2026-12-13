import type { ThemeColors } from "../../theme/types";
import { Achievements, Dashboard } from "../../components/TravelStories";
import { EntryDeck } from "../../components/AtlasKit";
import { CountrySeal } from "../../components/CountrySeal";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CountryStatusLoadState } from "../../components/CountryStatusLoadState";
import { DestinationSheet } from "../../components/DestinationSheet";
import { countries } from "../../data/countries";
import { useCountryStatuses } from "../../hooks/useCountryStatuses";
import { useDestinationGoal } from "../../hooks/useDestinationGoal";
import { useThemePreference } from "../../hooks/useThemePreference";
import { getCountryFlag } from "../../utils/countryHelpers";
import { nextMilestone, parseGoal, passportStamps } from "../../utils/passport";
import { calculateTravelStats } from "../../utils/stats";
import { getVisitYears } from "../../utils/visitTimeline";

export default function PassportScreen() {
  const {
    theme: { colors },
  } = useThemePreference();
  const s = useMemo(() => passportStyles(colors), [colors]);
  const { statuses, visitDates, territoryParents, loadState } = useCountryStatuses();
  const router = useRouter();
  const columns = useWindowDimensions().width >= 630 ? 3 : 2;
  const [selected, select] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const years = useMemo(() => getVisitYears(visitDates, statuses).reverse(), [visitDates, statuses]);
  const active = year && years.includes(year) ? year : null;
  const stamps = useMemo(() => passportStamps(statuses, visitDates, active), [statuses, visitDates, active]);
  const stats = useMemo(
    () => calculateTravelStats(countries, statuses, {}, territoryParents),
    [statuses, territoryParents],
  );
  const { visitedCount: count, totalCountries: total } = stats;
  const { goal, save, saving, error } = useDestinationGoal(total);
  const target = goal ?? nextMilestone(count, total);
  const valid = parseGoal(draft ?? "", total);
  const visits = stamps.reduce((n, stamp) => n + stamp.dates.length, 0);
  async function submit(value: number | null) {
    if (await save(value)) setDraft(null);
  }
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: colors.background }}>
      {loadState !== "ready" ? (
        <CountryStatusLoadState />
      ) : (
        <FlatList
          key={columns}
          numColumns={columns}
          data={stamps}
          keyExtractor={(item) => item.country.code}
          style={{ width: "100%", maxWidth: 780, alignSelf: "center" }}
          contentContainerStyle={{ padding: 12, paddingBottom: 36 }}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={s.header}>
              <Text style={[s.title, { color: colors.text }]}>My passport</Text>
              <View style={s.cover}>
                <View style={s.seal}>
                  <Icon name="earth" size={176} color={colors.onCover} style={{ opacity: 0.07 }} />
                </View>
                <View style={s.row}>
                  <Text style={s.eyebrow}>{goal ? "MY GOAL" : "NEXT MILESTONE"}</Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setDraft(draft === null ? String(target) : null)}
                    style={s.edit}
                  >
                    <Text style={s.coverText}>{draft !== null ? "Cancel" : goal ? "Edit goal" : "Set goal"}</Text>
                  </Pressable>
                </View>
                <Text style={s.number}>
                  {count}
                  <Text style={s.of}>
                    {" "}
                    / {target} {target === 1 ? "destination" : "destinations"}
                  </Text>
                </Text>
                <View style={s.track}>
                  <View style={[s.fill, { width: `${Math.min(100, (count / target) * 100)}%` }]} />
                </View>
                <Text style={s.coverText}>
                  {count >= target ? "Milestone reached!" : `${target - count} to go`} ·{" "}
                  {stats.visitedContinentCount} of {stats.totalContinents} continents
                </Text>
                {draft !== null && (
                  <>
                    <Text style={s.coverText}>Lifetime goal · 1 to {total} destinations</Text>
                    <View style={s.row}>
                      <TextInput
                        accessibilityLabel="Lifetime destination goal"
                        keyboardType="number-pad"
                        value={draft}
                        onChangeText={setDraft}
                        maxLength={3}
                        selectTextOnFocus
                        style={s.input}
                        editable={!saving}
                      />
                      <Pressable
                        accessibilityRole="button"
                        disabled={!valid || saving}
                        style={[s.button, { opacity: valid ? 1 : 0.5 }]}
                        onPress={() => void submit(valid)}
                      >
                        <Text style={[s.bold, { color: colors.onCoverAccent }]}>Save goal</Text>
                      </Pressable>
                    </View>
                    {goal !== null && (
                      <Pressable disabled={saving} accessibilityRole="button" onPress={() => void submit(null)}>
                        <Text style={s.coverText}>Use automatic milestones</Text>
                      </Pressable>
                    )}
                  </>
                )}
                {!!error && (
                  <Text accessibilityRole="alert" style={s.coverText}>
                    {error}
                  </Text>
                )}
              </View>
              <Dashboard />
              <EntryDeck kind="journal" />
              <Achievements />
              <Text style={[s.heading, { color: colors.text }]}>Entry stamps</Text>
              {years.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {[null, ...years].map((y) => (
                    <Pressable
                      key={y ?? "all"}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active === y }}
                      onPress={() => setYear(y)}
                      style={[s.chip, { backgroundColor: active === y ? colors.primary : colors.surface }]}
                    >
                      <Text style={[s.bold, { color: active === y ? colors.background : colors.text }]}>
                        {y ?? "All time"}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
              {active && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.navigate({ pathname: "/", params: { throughYear: String(active) } })}
                  style={[s.row, { backgroundColor: colors.primarySoft, padding: 14, borderRadius: 16 }]}
                >
                  <Text style={[s.bold, { color: colors.primary }]}>View map through {active}</Text>
                  <Icon name="map-outline" size={20} color={colors.primary} />
                </Pressable>
              )}
              <Text style={{ color: colors.textMuted }}>
                {active
                  ? `${visits} dated ${visits === 1 ? "visit" : "visits"} · ${stamps.filter((stamp) => !stamp.isReturn).length} new`
                  : "One stamp per visited country or territory, including places you’ve lived."}
              </Text>
            </View>
          }
          ListEmptyComponent={
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push("/countries")}
              style={[s.empty, { backgroundColor: colors.surface }]}
            >
              <Icon name="passport" size={46} color={colors.primary} />
              <Text style={[s.heading, { color: colors.text }]}>Collect your first stamp</Text>
              <Text style={{ color: colors.primary }}>Choose a destination →</Text>
            </Pressable>
          }
          renderItem={({ item: { country, dates, isReturn } }) => {
            const ink = [colors.primary, colors.accent, colors.lived][country.code.charCodeAt(0) % 3];
            return (
              <Pressable
                accessibilityRole="button"
                onPress={() => select(country.code)}
                style={{ width: `${100 / columns}%`, padding: 6 }}
              >
                <View style={[s.stamp, { borderColor: ink, backgroundColor: colors.surface }]}>
                  <Text style={[s.code, { color: ink }]}>
                    {country.code3} • {dates[dates.length - 1]?.slice(0, 4) ?? "UNDATED"}
                  </Text>
                  <View style={{ alignItems: "center", justifyContent: "center", height: 60, width: 90 }}>
                    <CountrySeal code={country.code} ink={ink} />
                    <Text style={{ position: "absolute", fontSize: 24, bottom: 0, right: 0 }}>
                      {getCountryFlag(country.code)}
                    </Text>
                  </View>
                  <Text style={[s.bold, { color: colors.text, textAlign: "center" }]}>{country.name}</Text>
                  <Text style={{ fontSize: 12, color: ink }}>
                    {dates.length > 1
                      ? `${dates.length} visits`
                      : isReturn
                        ? "Return visit"
                        : active
                          ? "First visit"
                          : statuses[country.code] === "lived"
                            ? "Lived"
                            : (dates[0] ?? "Add date")}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}
      <DestinationSheet code={selected} onClose={() => select(null)} />
    </SafeAreaView>
  );
}

const passportStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    header: { padding: 6, gap: 14, marginBottom: 8 },
    title: { fontSize: 34, fontWeight: "800", letterSpacing: -1 },
    cover: { backgroundColor: colors.cover, borderRadius: 24, padding: 20, gap: 12, overflow: "hidden" },
    seal: { position: "absolute", right: -25, bottom: -35 },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    edit: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 18, backgroundColor: colors.coverOverlay },
    eyebrow: { color: colors.coverAccent, letterSpacing: 1.6, fontSize: 11, fontWeight: "800" },
    coverText: { color: colors.onCover, fontWeight: "600" },
    number: { color: colors.onCover, fontSize: 44, fontWeight: "800" },
    of: { fontSize: 17, fontWeight: "500" },
    track: { backgroundColor: colors.coverTrack, height: 7, borderRadius: 5 },
    fill: { backgroundColor: colors.coverAccent, height: 7, borderRadius: 5 },
    input: {
      flex: 1,
      backgroundColor: colors.surface,
      color: colors.text,
      padding: 12,
      borderRadius: 12,
      fontSize: 16,
    },
    button: { backgroundColor: colors.coverAccent, padding: 14, borderRadius: 12 },
    bold: { fontSize: 15, fontWeight: "700" },
    heading: { fontSize: 22, fontWeight: "700" },
    chip: { borderRadius: 24, paddingVertical: 12, paddingHorizontal: 17 },
    empty: { alignItems: "center", gap: 12, padding: 28, borderRadius: 22 },
    stamp: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      padding: 12,
      borderRadius: 22,
      borderWidth: 1.5,
      borderStyle: "dashed",
    },
    code: { fontSize: 10, fontWeight: "800", letterSpacing: 1.4 },
  });
