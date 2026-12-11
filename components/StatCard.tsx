import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useThemePreference } from "../hooks/useThemePreference";

interface StatCardProps {
  label: string;
  value: string;
  detail: string;
  onPress?: () => void;
}

export function StatCard({ label, value, detail, onPress }: StatCardProps) {
  const { theme } = useThemePreference();
  const cardStyle = [
    styles.card,
    {
      backgroundColor: theme.colors.card,
      borderColor: theme.colors.border,
      shadowColor: theme.colors.shadow,
    },
  ];

  const content = (
    <>
      <View style={styles.heading}>
        <Text style={[styles.label, { color: theme.colors.textMuted }]}>{label}</Text>
        {onPress ? <MaterialCommunityIcons color={theme.colors.textMuted} name="chevron-right" size={18} /> : null}
      </View>
      <Text style={[styles.value, { color: theme.colors.text }]}>{value}</Text>
      <Text style={[styles.detail, { color: theme.colors.textMuted }]}>{detail}</Text>
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityHint="Opens the filtered country list"
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [cardStyle, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  ) : (
    <View style={cardStyle}>{content}</View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderWidth: 1,
    flexBasis: "48%",
    gap: 8,
    minHeight: 148,
    padding: 18,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 2,
  },
  heading: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  pressed: { opacity: 0.7 },
  label: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: "600",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  value: {
    fontSize: 31,
    fontWeight: "700",
  },
  detail: {
    fontSize: 14,
    lineHeight: 20,
  },
});
