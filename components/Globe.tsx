import { geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { useMemo, useRef, useState } from "react";
import { PanResponder, View } from "react-native";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";

import { WORLD_COUNTRY_LABEL_POINTS } from "../data/worldMapMeta";
import { useMapTheme } from "../hooks/useAtlas";
import type { CountryStatusMap } from "../theme/types";
import { getCountryStatusColor } from "../utils/countryHelpers";
import { Action, kit } from "./AtlasKit";
import { features } from "./CountrySeal";

const grid = geoGraticule10();
export function Globe({
  statuses,
  home,
  onPress,
  hidden,
}: {
  statuses: CountryStatusMap;
  home: string | null;
  onPress: (code: string) => void;
  hidden: boolean;
}) {
  const theme = useMapTheme();
  const c = theme.colors;
  const [[lon, lat], rotate] = useState<[number, number]>([12, 24]);
  const [size, resize] = useState(320);
  const start = useRef([lon, lat]);
  const projection = useMemo(
    () => geoOrthographic().rotate([-lon, -lat]).translate([200, 200]).scale(188).precision(0.75),
    [lon, lat],
  );
  const path = geoPath(projection);
  const turn = (x: number, y: number) => rotate([x, Math.min(89, Math.max(-89, y))]);
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => {
      start.current = [lon, lat];
    },
    onPanResponderMove: (_, g) =>
      turn(start.current[0] - (g.dx * 145) / size, start.current[1] + (g.dy * 145) / size),
    onPanResponderRelease: (e, g) => {
      if (Math.hypot(g.dx, g.dy) > 6) return;
      const x = (e.nativeEvent.locationX * 400) / size,
        y = (e.nativeEvent.locationY * 400) / size;
      if (Math.hypot(x - 200, y - 200) > 188) return;
      const point = projection.invert?.([x, y]);
      if (!point) return;
      const near = WORLD_COUNTRY_LABEL_POINTS.find((p) => geoDistance(point, p.lngLat) < 0.016);
      const code = near?.code ?? features.find((f) => geoContains(f.shape, point))?.code;
      if (code) onPress(code);
    },
  });
  return (
    <View
      onLayout={({ nativeEvent: { layout } }) => resize(Math.min(layout.width, 620, layout.height * 0.72))}
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: theme.isDark ? "#071523" : "#E1EDF5",
      }}
    >
      <View style={{ width: size, height: size }} {...responder.panHandlers}>
        <View pointerEvents="none" style={{ flex: 1 }}>
          <Svg width="100%" height="100%" viewBox="0 0 400 400">
            <Defs>
              <RadialGradient id="depth" cx="37%" cy="28%" r="74%">
                <Stop offset="0" stopColor="#ffffff" stopOpacity={0.14} />
                <Stop offset="65%" stopColor="#122640" stopOpacity={0.01} />
                <Stop offset="1" stopColor="#031427" stopOpacity={0.52} />
              </RadialGradient>
            </Defs>
            <Circle cx={200} cy={200} r={191} fill={c.primary} opacity={0.18} />
            <Circle cx={200} cy={200} r={188} fill={c.mapOcean} />
            <Path d={path(grid) ?? ""} stroke={c.primary} strokeWidth={0.45} opacity={0.26} fill="none" />
            {features.map(({ code, shape }) => {
              const d = path(shape);
              return d ? (
                <Path
                  key={code}
                  d={d}
                  fill={code === home ? c.mapHome : getCountryStatusColor(theme, statuses[code] ?? "unmarked")}
                  stroke={c.mapStroke}
                  strokeWidth={0.55}
                />
              ) : null;
            })}
            {WORLD_COUNTRY_LABEL_POINTS.map((p) => {
              if ((!statuses[p.code] && home !== p.code) || geoDistance([lon, lat], p.lngLat) > 1.55) return null;
              const pos = projection(p.lngLat);
              return pos ? (
                <Circle
                  key={p.code}
                  cx={pos[0]}
                  cy={pos[1]}
                  r={2.6}
                  stroke={c.surface}
                  strokeWidth={0.8}
                  fill={p.code === home ? c.mapHome : getCountryStatusColor(theme, statuses[p.code] ?? "unmarked")}
                />
              ) : null;
            })}
            <Circle cx={200} cy={200} r={188} fill="url(#depth)" />
          </Svg>
        </View>
      </View>
      {!hidden && (
        <View style={[kit.row, { justifyContent: "center" }]}>
          <Action label="West" icon="rotate-left" onPress={() => turn(lon - 35, lat)} />
          <Action label="Center" onPress={() => turn(12, 24)} />
          <Action label="East" icon="rotate-right" onPress={() => turn(lon + 35, lat)} />
        </View>
      )}
    </View>
  );
}
