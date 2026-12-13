import { readFileSync, writeFileSync } from "node:fs";
import { presimplify, simplify } from "topojson-simplify";
import { feature } from "topojson-client";
import { geoArea } from "d3-geo";

// Derive a lightweight rotating view from exactly the same borders as the flat map.
const source = readFileSync(new URL("../data/worldMap.ts", import.meta.url), "utf8");
const encoded = source.match(/^const WORLD_MAP_TOPOLOGY_JSON = (.*);$/m);
const topology = JSON.parse(JSON.parse(encoded[1]));
const weighted = presimplify(topology);
const small = simplify(weighted, 0.14);
const detailed = simplify(weighted, 0.0001);
const shapes = {};
for (const level of [small, detailed, topology]) {
  for (const item of feature(level, level.objects.countries).features) {
    if (shapes[item.id]) continue;
    const g = item.geometry;
    const polygons = (g.type === "Polygon" ? [g.coordinates] : g.coordinates)
      .filter((p) => p[0].length >= 4)
      .map((p) => p.map((r) => r.map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)])));
    const valid = polygons.filter((p) => {
      const area = geoArea({ type: "Polygon", coordinates: p });
      return area > 0 && area < 6;
    });
    if (valid.length) shapes[item.id] = valid;
  }
}
writeFileSync(new URL("../data/globe.json", import.meta.url), JSON.stringify(shapes));
