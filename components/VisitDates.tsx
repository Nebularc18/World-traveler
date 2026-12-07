import { useEffect, useMemo, useState } from "react";
import { AppState, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { useCountryStatuses } from "../hooks/useCountryStatuses";
import { useThemePreference } from "../hooks/useThemePreference";
import { isVisitDate } from "../utils/visitDates";

function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function VisitDates({ code }: { code: string }) {
  const { visitDates, changeVisitDate } = useCountryStatuses();
  const { theme: { colors } } = useThemePreference();
  const [entry, setEntry] = useState("");
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const dates = visitDates[code] ?? [];

  const [todayIso, setTodayIso] = useState(() => getTodayIso());
  const currentYear = Number.parseInt(todayIso.slice(0, 4), 10);
  const quickYears = useMemo(
    () => Array.from({ length: 12 }, (_, index) => String(currentYear - index)),
    [currentYear],
  );

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        setTodayIso(getTodayIso());
      }
    });
    return () => subscription.remove();
  }, []);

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
      <View style={styles.quickRow}>
        <Pressable
          accessibilityRole="button"
          disabled={saving || dates.includes(todayIso)}
          onPress={() => {
            const latestToday = getTodayIso();
            setTodayIso(latestToday);
            void save(latestToday);
          }}
          style={[
            styles.quickChip,
            {
              backgroundColor: colors.cardAlt,
              borderColor: colors.border,
              opacity: saving || dates.includes(todayIso) ? 0.5 : 1,
            },
          ]}
        >
          <Text style={[styles.quickChipText, { color: colors.text }]}>Today</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={saving || dates.includes(String(currentYear))}
          onPress={() => void save(String(currentYear))}
          style={[
            styles.quickChip,
            {
              backgroundColor: colors.cardAlt,
              borderColor: colors.border,
              opacity: saving || dates.includes(String(currentYear)) ? 0.5 : 1,
            },
          ]}
        >
          <Text style={[styles.quickChipText, { color: colors.text }]}>{currentYear}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={saving || dates.includes(String(currentYear - 1))}
          onPress={() => void save(String(currentYear - 1))}
          style={[
            styles.quickChip,
            {
              backgroundColor: colors.cardAlt,
              borderColor: colors.border,
              opacity: saving || dates.includes(String(currentYear - 1)) ? 0.5 : 1,
            },
          ]}
        >
          <Text style={[styles.quickChipText, { color: colors.text }]}>{currentYear - 1}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showYearPicker }}
          disabled={saving}
          onPress={() => setShowYearPicker((open) => !open)}
          style={[
            styles.quickChip,
            {
              backgroundColor: showYearPicker ? colors.primarySoft : colors.cardAlt,
              borderColor: showYearPicker ? colors.primary : colors.border,
            },
          ]}
        >
          <Text style={[styles.quickChipText, { color: showYearPicker ? colors.primary : colors.text }]}>
            Pick year
          </Text>
        </Pressable>
      </View>
      {showYearPicker ? (
        <View style={styles.yearGrid}>
          {quickYears.map((year) => {
            const exists = dates.includes(year);
            return (
              <Pressable
                accessibilityRole="button"
                disabled={saving || exists}
                key={year}
                onPress={() => void save(year)}
                style={[
                  styles.yearOption,
                  {
                    backgroundColor: exists ? colors.successSoft : colors.cardAlt,
                    borderColor: exists ? colors.success : colors.border,
                    opacity: saving ? 0.5 : 1,
                  },
                ]}
              >
                <Text style={[styles.quickChipText, { color: colors.text }]}>{year}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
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
          <Text style={{ color: colors.primary, fontWeight: "600" }}>Add visit</Text>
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
  quickRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  quickChip: {
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 34,
    paddingHorizontal: 10,
  },
  quickChipText: { fontSize: 13, fontWeight: "600" },
  yearGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  yearOption: {
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 34,
    minWidth: 64,
    paddingHorizontal: 8,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  date: { flex: 1 },
  input: { flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, minHeight: 44 },
  button: { minHeight: 44, justifyContent: "center", borderRadius: 10, paddingHorizontal: 12 },
});
