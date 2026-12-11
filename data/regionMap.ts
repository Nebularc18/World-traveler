import type { Feature, FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

import { regionsByCode, regionsByCountryCode } from "./regions";

export interface RegionFeatureProperties {
  code: string;
  countryCode: string;
  name: string;
}

type RegionsTopology = Topology<Record<string, GeometryCollection>>;

let cachedTopology: RegionsTopology | null = null;
const featureCollectionCache = new Map<string, FeatureCollection<Geometry, RegionFeatureProperties>>();

function getRegionsTopology(): RegionsTopology {
  if (!cachedTopology) {
    // Lazy-require and parse the compact TopoJSON only when region mode is opened.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { REGIONS_TOPOLOGY_JSON } = require("./regionsTopologyData") as { REGIONS_TOPOLOGY_JSON: string };
    cachedTopology = JSON.parse(REGIONS_TOPOLOGY_JSON) as RegionsTopology;
  }
  return cachedTopology;
}

export function getCountryRegionsGeoJson(
  countryCode: string,
): FeatureCollection<Geometry, RegionFeatureProperties> | null {
  if (!hasRegionPolygons(countryCode)) {
    return null;
  }

  const cached = featureCollectionCache.get(countryCode);
  if (cached) {
    return cached;
  }

  const topology = getRegionsTopology();
  const object = topology.objects[countryCode];
  if (!object) {
    return null;
  }

  const decoded = feature(topology, object) as FeatureCollection<Geometry>;
  const hydrated: FeatureCollection<Geometry, RegionFeatureProperties> = {
    type: "FeatureCollection",
    features: decoded.features.map((feat): Feature<Geometry, RegionFeatureProperties> => {
      const code = String(feat.id ?? "");
      const record = regionsByCode[code];
      return {
        type: "Feature",
        properties: {
          code,
          countryCode: record?.countryCode ?? countryCode,
          name: record?.name ?? code,
        },
        geometry: feat.geometry,
      };
    }),
  };

  featureCollectionCache.set(countryCode, hydrated);
  return hydrated;
}

export function hasRegionPolygons(countryCode: string): boolean {
  return Boolean(regionsByCountryCode[countryCode]?.length);
}
