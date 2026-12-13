import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { useAtlas } from "../hooks/useAtlas";
import { daysUntil, ideasFor, personalInsights } from "../utils/atlas";
import { getCountryFlag } from "../utils/countryHelpers";
import { calculateTravelStats } from "../utils/stats";
import { countries, countriesByCode } from "../data/countries";
import { Action, Heading, Hint, Panel, kit, TravelCover, useColors } from "./AtlasKit";

export function Ideas({ select }: { select: (code: string) => void }) {
  const c = useColors();
  const { statuses } = useCountryStatuses();
  const { book, tick } = useAtlas();
  const ideas = useMemo(() => ideasFor(statuses, book.entries), [statuses, book.entries]);
  const [index, show] = useState(0);
  if (!ideas.length) return null;
  const { country, reason } = ideas[index % ideas.length];
  return (
    <TravelCover code={country.code}>
      <View
        style={{
          backgroundColor: c.photoOverlay,
          borderRadius: 24,
          minHeight: 205,
          padding: 20,
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <View style={[kit.row, { justifyContent: "space-between" }]}>
          <Text style={{ color: c.coverAccent, fontWeight: "800", letterSpacing: 1.6, fontSize: 11 }}>
            EXPLORE · {country.continent.toUpperCase()}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Another idea"
            onPress={() => {
              tick();
              show(index + 1);
            }}
            style={{ padding: 11, backgroundColor: c.coverTrack, borderRadius: 26 }}
          >
            <Icon name="arrow-right" color={c.onCover} size={22} />
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" onPress={() => select(country.code)} style={{ gap: 6 }}>
          <Text style={{ color: c.onCover, fontWeight: "800", fontSize: 29 }}>
            {getCountryFlag(country.code)} {country.name}
          </Text>
          <Text style={{ color: c.onCover, fontWeight: "600", fontSize: 15 }}>{reason}</Text>
        </Pressable>
      </View>
    </TravelCover>
  );
}

export function Achievements() {
  const { statuses, regionStatuses, territoryParents, visitDates } = useCountryStatuses();
  const { book } = useAtlas();
  const c = useColors();
  const stats = useMemo(
    () => calculateTravelStats(countries, statuses, regionStatuses, territoryParents),
    [statuses, regionStatuses, territoryParents],
  );
  const insights = useMemo(() => personalInsights(statuses, visitDates), [statuses, visitDates]);
  const badges = [
    ["First stamp", "passport", stats.visitedCount, 1, "place"],
    ["Explorer", "compass", stats.visitedCount, 10, "places"],
    ["Globetrotter", "earth", stats.visitedContinentCount, 7, "continents"],
    ["Local expert", "map-marker-radius", stats.visitedRegionCount, 25, "regions"],
    [
      "Back again",
      "airplane-landing",
      insights.visits - insights.places.filter((p) => visitDates[p.code]?.length).length,
      1,
      "return",
    ],
    ["On a roll", "fire", insights.streak, 3, "years in a row"],
    ["Storyteller", "book-open-variant", book.entries.filter((e) => e.kind === "journal").length, 3, "memories"],
    ["Collector", "medal", stats.visitedCount, 50, "places"],
  ] as const;
  return (
    <View style={{ gap: 10 }}>
      <Heading>
        Badges · {badges.filter(([, , n, t]) => n >= t).length} / {badges.length}
      </Heading>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9 }}>
        {badges.map(([title, icon, n, target, unit]) => {
          const earned = n >= target;
          return (
            <View
              key={title}
              style={{
                width: 143,
                padding: 12,
                borderRadius: 18,
                alignItems: "center",
                gap: 6,
                backgroundColor: earned ? c.cover : c.surface,
              }}
            >
              <View
                style={{
                  padding: 4,
                  borderRadius: 36,
                  borderColor: earned ? c.coverAccent : c.border,
                  borderWidth: 1,
                }}
              >
                <View
                  style={{ borderRadius: 30, padding: 11, backgroundColor: earned ? c.coverAccent : c.cardAlt }}
                >
                  <Icon name={icon} color={earned ? c.onCoverAccent : c.textMuted} size={26} />
                </View>
              </View>
              <Text style={{ color: earned ? c.onCover : c.text, fontWeight: "800" }}>{title}</Text>
              <Text style={{ color: earned ? c.coverAccent : c.textMuted, fontSize: 12, textAlign: "center" }}>
                {earned ? "✓ " + target : n + " / " + target} {unit}
              </Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function Dashboard() {
  const { book } = useAtlas();
  const router = useRouter();
  const c = useColors();
  const next = book.entries
    .filter((e) => e.kind === "plan" && daysUntil(e.end || e.start) >= 0)
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  const last = book.entries.filter((e) => e.kind === "journal").sort((a, b) => b.start.localeCompare(a.start))[0];
  const entry = next ?? last;
  if (!entry) return null;
  const days = daysUntil(entry.start);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: "/entry", params: { id: entry.id } })}
      style={[kit.row, { backgroundColor: c.surface, borderRadius: 18, padding: 14, flexWrap: "nowrap" }]}
    >
      <Text style={{ fontSize: 26 }}>{getCountryFlag(entry.codes[0]) || "◎"}</Text>
      <View style={{ flex: 1 }}>
        <Hint>
          {next
            ? days > 0
              ? `Next trip · ${days} ${days === 1 ? "day" : "days"} to go`
              : "Traveling now"
            : "Latest memory · " + entry.start}
        </Hint>
        <Text numberOfLines={1} style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>
          {entry.title}
        </Text>
      </View>
      <Icon name="chevron-right" color={c.primary} size={20} />
    </Pressable>
  );
}

export function YearReview() {
  const c = useColors();
  const { statuses, visitDates } = useCountryStatuses();
  const { book } = useAtlas();
  const router = useRouter();
  const [chosen, setChosen] = useState<number | null>(null);
  const all = useMemo(() => personalInsights(statuses, visitDates), [statuses, visitDates]);
  const memories = book.entries.filter((e) => e.kind === "journal");
  const years = [...new Set([...all.years, ...memories.map((e) => Number(e.start.slice(0, 4)))])].sort(
    (a, b) => b - a,
  );
  const year = chosen && years.includes(chosen) ? chosen : years[0];
  const review = useMemo(() => personalInsights(statuses, visitDates, year), [statuses, visitDates, year]);
  const journal = memories.filter((e) => Number(e.start.slice(0, 4)) === year);
  const photo = journal.find((e) => e.photos.length)?.photos[0];
  return (
    <View style={{ gap: 14 }}>
      {year && (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {years.map((y) => (
              <Action key={y} label={String(y)} selected={year === y} onPress={() => setChosen(y)} />
            ))}
          </ScrollView>
          <TravelCover code={review.places[0]?.code ?? journal[0]?.codes[0] ?? "IS"} photo={photo}>
            <View style={{ padding: 20, gap: 12, backgroundColor: c.photoOverlay, borderRadius: 22 }}>
              <Text style={{ fontSize: 13, letterSpacing: 2, color: c.coverAccent, fontWeight: "800" }}>
                YOUR YEAR IN REVIEW
              </Text>
              <Text style={{ color: c.onCover, fontSize: 44, fontWeight: "800" }}>{year}</Text>
              <Text style={{ color: c.onCover, fontSize: 18, fontWeight: "700" }}>
                {review.places.length} {review.places.length === 1 ? "destination" : "destinations"} ·{" "}
                {review.first} new
              </Text>
              <Text style={{ color: c.onCover }}>
                {review.visits} dated {review.visits === 1 ? "visit" : "visits"} · {review.continents}{" "}
                {review.continents === 1 ? "continent" : "continents"} · {journal.length}{" "}
                {journal.length === 1 ? "memory" : "memories"}
              </Text>
              {!!review.places.length && (
                <Text style={{ fontSize: 23 }}>
                  {review.places.map((p) => getCountryFlag(p.code) || p.code).join(" ")}
                </Text>
              )}
              {!!review.legs && (
                <Text style={{ color: c.onCover }}>≈ {review.km.toLocaleString()} km between dated stops</Text>
              )}
              {!!review.visits && (
                <Action
                  label={`Map through ${year}`}
                  icon="map-outline"
                  onPress={() => router.navigate({ pathname: "/", params: { throughYear: String(year) } })}
                />
              )}
              {journal.map((e) => (
                <Pressable
                  key={e.id}
                  accessibilityRole="button"
                  onPress={() => router.push({ pathname: "/entry", params: { id: e.id } })}
                >
                  <Text style={{ color: c.onCover, fontWeight: "700", paddingVertical: 6 }}>
                    ↗ {e.title} · {countriesByCode[e.codes[0]].name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </TravelCover>
        </>
      )}
      <Panel>
        <Heading>All-time highlights</Heading>
        {all.north && (
          <Hint>
            Northernmost destination · {getCountryFlag(all.north.code)} {all.north.name}
          </Hint>
        )}
        <Hint>
          Longest streak · {all.streak} consecutive {all.streak === 1 ? "year" : "years"} with dated visits
        </Hint>
        {all.legs ? (
          <>
            <Heading>≈ {all.km.toLocaleString()} km</Heading>
            <Hint>
              Estimated straight lines between country map points, using consecutive full dates. Same-day stops
              with unknown order are skipped. The northernmost place also uses map points.
            </Hint>
          </>
        ) : (
          <Hint>
            Add full dates in two different destinations to estimate the distance between them. The northernmost
            place uses country map points.
          </Hint>
        )}
      </Panel>
    </View>
  );
}
