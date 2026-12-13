import { CountrySeal } from "./CountrySeal";
import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useState, type ComponentProps, type ReactNode } from "react";
import { ImageBackground, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { countriesByCode } from "../data/countries";
import { useAtlas } from "../hooks/useAtlas";
import { useThemePreference } from "../hooks/useThemePreference";
import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { daysUntil, type Entry } from "../utils/atlas";
import { collectionProgress } from "../utils/passport";
import { getCountryFlag } from "../utils/countryHelpers";

export const covers = [
  require("../assets/collections/iceland.jpg"),
  require("../assets/collections/japan.jpg"),
  require("../assets/collections/greece.jpg"),
  require("../assets/collections/peru.jpg"),
];
const photos: Record<string, number> = {
  IS: covers[0],
  JP: covers[1],
  GR: covers[2],
  PE: covers[3],
  NO: require("../assets/collections/NO.jpg"),
  FR: require("../assets/collections/FR.jpg"),
  SE: require("../assets/collections/SE.jpg"),
  AR: require("../assets/collections/AR.jpg"),
};
export function TravelCover({ code, photo, children }: { code: string; photo?: string; children: ReactNode }) {
  const c = useColors();
  const source = photo ? { uri: photo } : photos[code];
  if (source)
    return (
      <ImageBackground style={{ overflow: "hidden", borderRadius: 20 }} source={source}>
        {children}
      </ImageBackground>
    );
  return (
    <View style={{ backgroundColor: c.cover, overflow: "hidden", borderRadius: 20 }}>
      <View pointerEvents="none" style={{ position: "absolute", right: 48, top: 32, transform: [{ scale: 3.5 }] }}>
        <CountrySeal code={code} ink={c.onCover} />
      </View>
      {children}
    </View>
  );
}
export function useColors() {
  return useThemePreference().theme.colors;
}
export function Panel({ children }: { children: ReactNode }) {
  const c = useColors();
  return <View style={[kit.panel, { backgroundColor: c.surface, borderColor: c.border }]}>{children}</View>;
}
export function Heading({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={{ color: c.text, fontSize: 21, fontWeight: "800", letterSpacing: -0.4 }}>{children}</Text>;
}
export function Hint({ children }: { children: ReactNode }) {
  const c = useColors();
  return <Text style={{ color: c.textMuted, fontSize: 14, lineHeight: 20 }}>{children}</Text>;
}
type SymbolName = ComponentProps<typeof Icon>["name"];
export function Action({
  icon,
  label,
  onPress,
  primary = false,
  disabled = false,
  selected,
}: {
  icon?: SymbolName;
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  selected?: boolean;
}) {
  const c = useColors();
  const { tick } = useAtlas();
  const color = primary || selected ? c.background : c.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={() => {
        tick();
        onPress();
      }}
      style={({ pressed }) => [
        kit.action,
        {
          backgroundColor: primary || selected ? c.primary : c.primarySoft,
          opacity: disabled ? 0.45 : pressed ? 0.72 : 1,
        },
      ]}
    >
      {icon && <Icon name={icon} color={color} size={19} />}
      <Text style={{ color, fontWeight: "700", flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
}
export function Field(props: ComponentProps<typeof TextInput>) {
  const c = useColors();
  return (
    <TextInput
      accessibilityLabel={props.placeholder}
      placeholderTextColor={c.textMuted}
      {...props}
      style={[
        {
          color: c.text,
          backgroundColor: c.cardAlt,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 14,
          minHeight: 48,
          padding: 12,
          fontSize: 16,
        },
        props.style,
      ]}
    />
  );
}

export function EntryDeck({ kind }: { kind: Entry["kind"] }) {
  const { book, state } = useAtlas();
  const { statuses } = useCountryStatuses();
  const [all, setAll] = useState(false);
  const router = useRouter();
  const c = useColors();
  const entries = book.entries
    .filter((e) => e.kind === kind)
    .sort((a, b) => (kind === "plan" ? a.start.localeCompare(b.start) : b.start.localeCompare(a.start)));
  const journal = kind === "journal",
    plan = kind === "plan";
  const label = journal ? "Journal" : plan ? "Upcoming trips" : "My collections";
  return (
    <View style={{ gap: 10 }}>
      <View style={[kit.row, { justifyContent: "space-between" }]}>
        <Heading>{label}</Heading>
        <Action
          icon="plus"
          label={journal ? "New memory" : plan ? "Plan a trip" : "New list"}
          disabled={state !== "ready"}
          onPress={() => router.push({ pathname: "/entry", params: { kind } })}
        />
      </View>
      {state === "error" ? (
        <Hint>Library unavailable. Your saved data has been left in place.</Hint>
      ) : !entries.length ? (
        <Hint>
          {journal
            ? "Keep the photos and stories behind your stamps."
            : plan
              ? "Save dates and a packing list before you go."
              : "Build a challenge from your own destinations."}
        </Hint>
      ) : null}
      {(all ? entries : entries.slice(0, 2)).map((e) => {
        const days = daysUntil(e.start);
        const count = collectionProgress(e.codes, statuses).visited.length;
        const detail = journal
          ? e.start
          : plan
            ? days > 0
              ? `In ${days} ${days === 1 ? "day" : "days"} · ${e.start}`
              : days === 0
                ? "Starts today"
                : e.end && daysUntil(e.end) >= 0
                  ? "Underway"
                  : "Ready to journal"
            : `${count} / ${e.codes.length} visited`;
        return (
          <Pressable
            key={e.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/entry", params: { id: e.id } })}
            style={{ borderRadius: 19, overflow: "hidden", backgroundColor: c.surface }}
          >
            <TravelCover code={e.codes[0]} photo={e.photos[0]}>
              <View
                style={{
                  backgroundColor: c.photoOverlay,
                  padding: 18,
                  gap: 6,
                  minHeight: 128,
                  justifyContent: "flex-end",
                }}
              >
                <Text style={{ color: c.coverAccent, fontWeight: "700" }}>
                  {detail}
                  {plan && e.tasks.length
                    ? ` · ${e.tasks.filter((t) => t.done).length}/${e.tasks.length} ready`
                    : ""}
                </Text>
                <Text style={{ color: c.onCover, fontSize: 23, fontWeight: "800" }}>{e.title}</Text>
                <Text numberOfLines={1} style={{ color: c.onCover }}>
                  {e.codes.map((code) => getCountryFlag(code) + " " + countriesByCode[code].name).join("  ·  ")}
                </Text>
              </View>
            </TravelCover>
            {journal && !!e.note && (
              <Text style={{ padding: 14, color: c.text, lineHeight: 20 }} numberOfLines={3}>
                {e.note}
              </Text>
            )}
            {!journal && !plan && (
              <View
                style={{
                  marginHorizontal: 14,
                  marginVertical: 10,
                  height: 5,
                  borderRadius: 6,
                  backgroundColor: c.border,
                  overflow: "hidden",
                }}
              >
                <View
                  style={{ height: 5, width: `${(count / e.codes.length) * 100}%`, backgroundColor: c.success }}
                />
              </View>
            )}
          </Pressable>
        );
      })}
      {entries.length > 2 && (
        <Action label={all ? "Show less" : `See all ${entries.length}`} onPress={() => setAll(!all)} />
      )}
    </View>
  );
}
export const kit = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  panel: { borderRadius: 22, padding: 16, borderWidth: 1, gap: 12 },
  action: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 14,
    minHeight: 44,
    paddingVertical: 9,
    borderRadius: 15,
    maxWidth: "100%",
  },
  content: { gap: 18, padding: 16, paddingBottom: 52, width: "100%", maxWidth: 760, alignSelf: "center" },
});
