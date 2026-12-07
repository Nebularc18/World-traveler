import { usePathname } from "expo-router";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCountryStatuses, type SavedCountryStatusChange } from "../hooks/useCountryStatuses";
import { useThemePreference } from "../hooks/useThemePreference";
import { getCountryByCode } from "../utils/countryHelpers";

const UNDO_TIMEOUT = 10_000;

export function CountryStatusNotice() {
  const { recentChange, loadState } = useCountryStatuses();
  return loadState === "ready" && recentChange ? (
    <StatusNotice key={recentChange.id} change={recentChange} />
  ) : null;
}

function StatusNotice({ change }: { change: SavedCountryStatusChange }) {
  const { dismissCountryStatusNotice, undoCountryStatus } = useCountryStatuses();
  const { theme: { colors } } = useThemePreference();
  const { bottom } = useSafeAreaInsets();
  const pathname = usePathname();
  const [isUndoing, setIsUndoing] = useState(false);
  const [result, setResult] = useState<"undone" | "changed" | "failed" | null>(null);
  const name = getCountryByCode(change.code)?.name ?? change.code;
  const canUndo = result === null || result === "failed";
  const offset = pathname === "/countries" ? 12 : pathname === "/" && Platform.OS !== "web" ? 132 : 76;
  const message = {
    lived: `${name} marked as lived.`,
    visited: `${name} marked as visited.`,
    transited: `${name} marked as transited.`,
    wishlisted: `${name} added to your wishlist.`,
    unmarked: `Status cleared for ${name}.`,
  }[change.status];
  const resultMessage = {
    undone: `Status restored for ${name}.`,
    changed: `The status for ${name} has already changed.`,
    failed: "Couldn’t undo the change. Try again.",
  };
  const displayedMessage = result ? resultMessage[result] : message;

  useEffect(() => {
    if (Platform.OS === "ios") {
      AccessibilityInfo.announceForAccessibility(displayedMessage);
    }
  }, [displayedMessage]);

  useEffect(() => {
    if (isUndoing) {
      return;
    }

    let active = true;
    let timeout: ReturnType<typeof setTimeout>;
    const duration = canUndo ? UNDO_TIMEOUT : 4000;
    const recommendedDuration = Platform.OS === "android"
      ? AccessibilityInfo.getRecommendedTimeoutMillis(duration).catch(() => duration)
      : Promise.resolve(duration);
    void recommendedDuration.then((delay) => {
      if (active) {
        timeout = setTimeout(() => dismissCountryStatusNotice(change.id), delay);
      }
    });
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [canUndo, change.id, dismissCountryStatusNotice, isUndoing]);

  async function undo() {
    setIsUndoing(true);
    try {
      setResult(await undoCountryStatus(change) ? "undone" : "changed");
    } catch {
      setResult("failed");
    } finally {
      setIsUndoing(false);
    }
  }

  return (
    <View pointerEvents="box-none" style={[styles.position, { bottom: bottom + offset }]}>
      <View style={[styles.notice, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}>
        <Text accessibilityLiveRegion="polite" aria-live="polite" style={[styles.message, { color: colors.text }]}>
          {displayedMessage}
        </Text>
        {canUndo ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: isUndoing }}
            disabled={isUndoing}
            onPress={() => void undo()}
            style={styles.action}
          >
            <Text style={{ color: colors.primary, fontWeight: "700" }}>
              {isUndoing ? "Undoing…" : "Undo"}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  position: { alignItems: "center", left: 16, position: "absolute", right: 16, zIndex: 1 },
  notice: {
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    maxWidth: 520,
    paddingHorizontal: 12,
    width: "100%",
  },
  message: { flex: 1, paddingVertical: 12 },
  action: { alignItems: "center", justifyContent: "center", minHeight: 44, paddingHorizontal: 8 },
});
