import { memo } from "react";
import { geoArea, geoPath, geoIdentity } from "d3-geo";
import Svg, { Path } from "react-native-svg";
import type { MultiPolygon, Polygon } from "geojson";
import shapes from "../data/globe.json";
export const features = Object.entries(shapes).map(([code, coordinates]) => ({
  code,
  shape: { type: "MultiPolygon", coordinates } as MultiPolygon,
}));

const outlines = new Map<string, string>();
export const CountrySeal = memo(function CountrySeal({ code, ink }: { code: string; ink: string }) {
  let path = outlines.get(code);
  if (!path) {
    const polygons = features
      .find((f) => f.code === code)
      ?.shape.coordinates.map((coordinates) => ({ type: "Polygon", coordinates }) as Polygon);
    const main = polygons?.sort((a, b) => geoArea(b) - geoArea(a))[0];
    if (!main) return null;
    path =
      geoPath(
        geoIdentity()
          .reflectY(true)
          .fitExtent(
            [
              [4, 4],
              [76, 60],
            ],
            main,
          ),
      )(main) ?? "";
    outlines.set(code, path);
  }
  return (
    <Svg width={80} height={64} viewBox="0 0 80 64">
      <Path d={path} fill={ink} opacity={0.15} stroke={ink} strokeWidth={2} />
    </Svg>
  );
});
