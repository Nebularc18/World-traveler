import { EntryDeck, covers as photos } from "../../components/AtlasKit";
import { Ideas } from "../../components/TravelStories";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CountryStatusLoadState } from "../../components/CountryStatusLoadState";
import { DestinationSheet } from "../../components/DestinationSheet";
import { countries, countriesByCode } from "../../data/countries";
import { useCountryStatuses } from "../../hooks/useCountryStatuses";
import { useThemePreference } from "../../hooks/useThemePreference";
import { getCountryFlag, getCountryStatusLabel } from "../../utils/countryHelpers";
import { collections, collectionProgress } from "../../utils/passport";

export default function DiscoverScreen() {
  const {
    theme: { colors },
  } = useThemePreference();
  const { statuses, loadState } = useCountryStatuses();
  const router = useRouter();
  const [expanded, setExpanded] = useState<number | null>(null);
  const [selected, select] = useState<string | null>(null);
  const saved = countries.filter((country) => statuses[country.code] === "wishlisted");
  const [pick, setPick] = useState(0);
  const featured = saved.length ? saved[pick % saved.length] : null;
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={{ flex: 1, backgroundColor: colors.background }}>
      {loadState !== "ready" ? (
        <CountryStatusLoadState />
      ) : (
        <ScrollView contentContainerStyle={s.content}>
          <Text style={[s.title, { color: colors.text }]}>Where next?</Text>
          <Ideas select={select} />
          <EntryDeck kind="plan" />
          <View style={[s.card, { backgroundColor: colors.surface }]}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push({ pathname: "/countries", params: { filter: "wishlisted" } })}
              style={s.row}
            >
              <Icon name="bookmark" color={colors.warning} size={22} />
              <Text style={[s.name, { color: colors.text }]}>My wishlist · {saved.length}</Text>
              <Icon name="arrow-right" size={20} color={colors.primary} />
            </Pressable>
            {featured ? (
              <View style={[s.row, { backgroundColor: colors.cardAlt }]}>
                <Pressable style={{ flex: 1 }} accessibilityRole="button" onPress={() => select(featured.code)}>
                  <Text style={{ color: colors.textMuted }}>From your wishlist · {featured.continent}</Text>
                  <Text style={[s.heading, { color: colors.text }]}>
                    {getCountryFlag(featured.code)} {featured.name}
                  </Text>
                </Pressable>
                {saved.length > 1 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Suggest another saved destination"
                    style={[s.shuffle, { backgroundColor: colors.primarySoft }]}
                    onPress={() => setPick(pick + 1 + Math.floor(Math.random() * (saved.length - 1)))}
                  >
                    <Icon name="shuffle" size={22} color={colors.primary} />
                  </Pressable>
                )}
              </View>
            ) : (
              <Text style={{ paddingHorizontal: 18, paddingBottom: 18, color: colors.textMuted }}>
                Open a destination below and choose Wishlist to save it here.
              </Text>
            )}
          </View>
          <EntryDeck kind="list" />
          <Text style={[s.heading, { color: colors.text }]}>Travel collections</Text>
          {collections.map(({ title, codes }, i) => {
            const { visited, saved, ordered } = collectionProgress(codes, statuses);
            const open = expanded === i;
            return (
              <View key={title} style={[s.card, { backgroundColor: colors.surface }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: open }}
                  onPress={() => setExpanded(open ? null : i)}
                >
                  <ImageBackground source={photos[i]} style={s.cover}>
                    <View style={[s.badge, { backgroundColor: colors.photoBadge }]}>
                      <Text style={[s.badgeText, { color: colors.onCover }]}>
                        {visited.length === codes.length
                          ? "✓ Complete"
                          : `${visited.length} / ${codes.length} visited`}
                      </Text>
                    </View>
                  </ImageBackground>
                  <View style={s.row}>
                    <View style={{ flex: 1, gap: 5 }}>
                      <Text style={[s.heading, { color: colors.text }]}>{title}</Text>
                      <Text style={{ color: colors.textMuted }}>
                        {saved.length} saved · {codes.length - visited.length} left to visit
                      </Text>
                    </View>
                    <Icon color={colors.primary} name={open ? "chevron-up" : "chevron-down"} size={24} />
                  </View>
                  <View
                    style={{
                      backgroundColor: colors.border,
                      height: 5,
                      marginHorizontal: 16,
                      marginBottom: 16,
                      borderRadius: 4,
                      overflow: "hidden",
                    }}
                  >
                    <View
                      style={{
                        backgroundColor: colors.success,
                        width: `${(visited.length / codes.length) * 100}%`,
                        height: 5,
                      }}
                    />
                  </View>
                </Pressable>
                {open &&
                  ordered.map((code) => (
                    <Pressable
                      key={code}
                      accessibilityRole="button"
                      onPress={() => select(code)}
                      style={[
                        s.row,
                        { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
                      ]}
                    >
                      <Text style={[s.name, { color: colors.text }]}>
                        {getCountryFlag(code)} {countriesByCode[code].name}
                      </Text>
                      <Text style={{ color: colors.textMuted }}>
                        {getCountryStatusLabel(statuses[code] ?? "unmarked")}
                      </Text>
                      <Icon color={colors.textMuted} name="chevron-right" size={18} />
                    </Pressable>
                  ))}
              </View>
            );
          })}
        </ScrollView>
      )}
      <DestinationSheet code={selected} onClose={() => select(null)} />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  content: { padding: 18, paddingBottom: 40, gap: 16, maxWidth: 760, width: "100%", alignSelf: "center" },
  title: { fontSize: 34, fontWeight: "800", letterSpacing: -1 },
  heading: { fontSize: 21, fontWeight: "700" },
  name: { flex: 1, fontSize: 16, fontWeight: "600" },
  card: { borderRadius: 22, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", padding: 16, gap: 10 },
  cover: { aspectRatio: 2.45, padding: 14, alignItems: "flex-end" },
  badge: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  badgeText: { fontWeight: "700", fontSize: 13 },
  shuffle: { padding: 12, borderRadius: 24 },
});
