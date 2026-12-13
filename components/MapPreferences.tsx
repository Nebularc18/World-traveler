import { useState } from "react";
import { Text, View } from "react-native";
import { palettes } from "../utils/atlas";
import { useAtlas, useMapTheme } from "../hooks/useAtlas";
import { Action, Heading, kit, Panel } from "./AtlasKit";

export function MapPreferences() {
  const { book, save } = useAtlas();
  const { colors } = useMapTheme();
  const [error, setError] = useState(false);
  const choices = {
    labels: "Place names",
    legend: "Legend",
    wishlist: "Wishlist colors",
    home: "Home color",
    haptics: "Haptics",
  };
  function apply(patch: Partial<typeof book>) {
    setError(false);
    void save((a) => ({ ...a, ...patch })).catch(() => setError(true));
  }
  return (
    <Panel>
      <Heading>Map & feedback</Heading>
      <View style={kit.row}>
        {(Object.keys(palettes) as (keyof typeof palettes)[]).map((name) => (
          <Action
            key={name}
            label={name}
            selected={book.palette === name}
            onPress={() => apply({ palette: name })}
          />
        ))}
      </View>
      <View style={kit.row}>
        {[colors.mapVisited, colors.mapWishlisted, colors.mapLived, colors.mapTransited, colors.mapHome].map(
          (color) => (
            <View key={color} style={{ flex: 1, height: 22, borderRadius: 8, backgroundColor: color }} />
          ),
        )}
      </View>
      <View style={kit.row}>
        {(Object.keys(choices) as (keyof typeof choices)[]).map((key) => (
          <Action
            key={key}
            icon={book[key] ? "check-circle" : "circle-outline"}
            label={choices[key]}
            selected={book[key]}
            onPress={() => apply({ [key]: !book[key] })}
          />
        ))}
      </View>
      {error && <Text style={{ color: colors.accent }}>Couldn’t save your preferences.</Text>}
    </Panel>
  );
}
