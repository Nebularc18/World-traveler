import { StyleSheet, Text, View } from "react-native";

import { useMapTheme } from "../hooks/useAtlas";

interface MapLegendProps {
  showHome?: boolean;
  showWishlist?: boolean;
  showLived?: boolean;
  showTransited?: boolean;
}

export function MapLegend({
  showHome = false,
  showWishlist = true,
  showLived = false,
  showTransited = false,
}: MapLegendProps) {
  const theme = useMapTheme();

  const legendItems = [
    ...(showHome ? [{ label: "Home", colorKey: "mapHome" as const }] : []),
    ...(showLived ? [{ label: "Lived", colorKey: "mapLived" as const }] : []),
    { label: "Visited", colorKey: "mapVisited" as const },
    ...(showTransited ? [{ label: "Transited", colorKey: "mapTransited" as const }] : []),
    ...(showWishlist ? [{ label: "Wishlisted", colorKey: "mapWishlisted" as const }] : []),
    { label: "Unmarked", colorKey: "mapUnmarked" as const },
  ];

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}
    >
      {legendItems.map((item) => (
        <View key={item.label} style={styles.item}>
          <View
            style={[
              styles.swatch,
              {
                backgroundColor: theme.colors[item.colorKey],
                borderColor: theme.colors.mapStroke,
              },
            ]}
          />
          <Text style={[styles.label, { color: theme.colors.textMuted }]}>{item.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 12,
    justifyContent: "center",
    rowGap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  item: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  swatch: {
    borderRadius: 999,
    borderWidth: 1,
    height: 12,
    width: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
  },
});
