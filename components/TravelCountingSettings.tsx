import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { countries, countriesByCode } from "../data/countries";
import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { useThemePreference } from "../hooks/useThemePreference";
import { normalizeCountrySearch, rankCountrySearch } from "../utils/countrySearch";
import { disputedTerritories, disputedTerritoryOptions, getTerritoryParent } from "../utils/territoryCounting";

export function TravelCountingSettings() {
  const { homeCountry, loadState, setHomeCountry, setTerritoryParent, territoryParents } = useCountryStatuses();
  const { theme: { colors } } = useThemePreference();
  const [choosingHome, setChoosingHome] = useState(false);
  const [showTerritories, setShowTerritories] = useState(false);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const search = normalizeCountrySearch(query);
  const matches = search ? countries
    .filter(({ code }) => code.length === 2)
    .map((country) => ({ ...country, rank: rankCountrySearch(country, search) }))
    .filter(({ rank }) => rank === 0 || rank === 1)
    .sort((left, right) => left.rank - right.rank)
    .slice(0, 8) : [];

  async function save(change: () => Promise<void>) {
    setSaving(true);
    setError(null);
    try {
      await change();
    } catch {
      setError("Couldn't save your travel settings. Try again.");
    } finally {
      setSaving(false);
    }
  }

  function chooseHome(code: string | null) {
    void save(async () => {
      await setHomeCountry(code);
      setChoosingHome(false);
      setQuery("");
    });
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.text }]}>Travel settings</Text>
      <Text style={[styles.label, { color: colors.text }]}>Home country</Text>
      <Text style={{ color: colors.textMuted }}>Geostats skips this location when importing visits.</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: choosingHome }}
        disabled={saving || loadState !== "ready"}
        onPress={() => setChoosingHome(!choosingHome)}
        style={[styles.button, { backgroundColor: colors.cardAlt }]}
      >
        <Text style={{ color: colors.text }}>{homeCountry ? countriesByCode[homeCountry]?.name ?? homeCountry : "Choose home country"}</Text>
      </Pressable>
      {choosingHome ? (
        <View style={styles.group}>
          <TextInput
            accessibilityLabel="Search for a home country"
            editable={!saving}
            onChangeText={setQuery}
            placeholder="Search countries and territories"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            value={query}
          />
          {matches.map(({ code, name }) => (
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              key={code}
              onPress={() => chooseHome(code)}
              style={styles.button}
            >
              <Text style={{ color: colors.text }}>{name}</Text>
            </Pressable>
          ))}
          {search && matches.length === 0 ? <Text style={{ color: colors.textMuted }}>No matching places.</Text> : null}
          {homeCountry ? (
            <Pressable accessibilityRole="button" disabled={saving} onPress={() => chooseHome(null)} style={styles.button}>
              <Text style={{ color: colors.primary }}>Clear home country</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: showTerritories }}
        disabled={loadState !== "ready"}
        onPress={() => setShowTerritories(!showTerritories)}
        style={[styles.button, { backgroundColor: colors.cardAlt }]}
      >
        <Text style={[styles.label, { color: colors.text }]}>Disputed territory counting</Text>
      </Pressable>
      {showTerritories ? (
        <View style={styles.group}>
          <Text style={{ color: colors.textMuted }}>Choose how each place counts in your travel stats. The map shows where each visit was logged.</Text>
          {disputedTerritories.map(({ code, name }) => {
            const parent = getTerritoryParent(code, territoryParents);
            const recommended = getTerritoryParent(code, {});
            const choices = [code, ...disputedTerritoryOptions[code].choices];
            return (
              <View key={code} style={[styles.territory, { borderColor: colors.border }]}>
                <Text style={[styles.label, { color: colors.text }]}>{name}</Text>
                <View style={styles.options}>
                  {choices.map((choice) => {
                    const label = choice === code ? "Count separately" : countriesByCode[choice].name;
                    return (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: choice === parent }}
                        disabled={saving || choice === parent}
                        key={choice}
                        onPress={() => void save(() => setTerritoryParent(code, choice))}
                        style={[styles.button, { backgroundColor: choice === parent ? colors.primarySoft : colors.cardAlt }]}
                      >
                        <Text style={{ color: choice === parent ? colors.primary : colors.text }}>
                          {label}{choice === recommended ? " · Default" : ""}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
      {error ? <Text accessibilityLiveRegion="polite" style={{ color: colors.warning }}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  title: { fontSize: 20, fontWeight: "700" },
  label: { fontSize: 16, fontWeight: "700" },
  group: { gap: 4 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, minHeight: 44 },
  button: { minHeight: 44, justifyContent: "center", borderRadius: 10, paddingHorizontal: 12 },
  territory: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 10, gap: 6 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
});
