import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { useThemePreference } from "../hooks/useThemePreference";
import { isVisitDate } from "../utils/visitDates";

export function VisitDates({ code }: { code: string }) {
  const { visitDates, changeVisitDate } = useCountryStatuses();
  const { theme: { colors } } = useThemePreference();
  const [entry, setEntry] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const dates = visitDates[code] ?? [];

  async function save(date: string, remove = false) {
    if (!isVisitDate(date)) {
      setError("Enter a year or a valid date in YYYY-MM-DD format.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await changeVisitDate(code, date, remove);
      if (!remove) {
        setEntry("");
      }
    } catch {
      setError("Couldn't save the visit date. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.section}>
      <Text style={[styles.title, { color: colors.text }]}>Visit dates</Text>
      <View style={styles.row}>
        <TextInput
          accessibilityLabel="Visit year or date"
          autoCorrect={false}
          editable={!saving}
          maxLength={10}
          onChangeText={setEntry}
          onSubmitEditing={() => void save(entry.trim())}
          placeholder="YYYY or YYYY-MM-DD"
          placeholderTextColor={colors.textMuted}
          returnKeyType="done"
          style={[styles.input, { borderColor: colors.border, color: colors.text }]}
          value={entry}
        />
        <Pressable
          accessibilityRole="button"
          disabled={saving || !entry.trim()}
          onPress={() => void save(entry.trim())}
          style={[styles.button, { backgroundColor: colors.primarySoft }]}
        >
          <Text style={{ color: colors.primary }}>Add visit</Text>
        </Pressable>
      </View>
      {error ? <Text accessibilityLiveRegion="polite" style={{ color: colors.warning }}>{error}</Text> : null}
      {[...dates].reverse().map((date) => (
        <View key={date} style={styles.row}>
          <Text style={[styles.date, { color: colors.text }]}>{date}</Text>
          <Pressable
            accessibilityLabel={`Remove visit from ${date}`}
            accessibilityRole="button"
            disabled={saving}
            onPress={() => void save(date, true)}
            style={styles.button}
          >
            <Text style={{ color: colors.textMuted }}>Remove</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  title: { fontSize: 16, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  date: { flex: 1 },
  input: { flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, minHeight: 44 },
  button: { minHeight: 44, justifyContent: "center", borderRadius: 10, paddingHorizontal: 12 },
});
