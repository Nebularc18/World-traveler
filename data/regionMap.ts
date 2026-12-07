import type { FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

import rawTopology from "./regionsTopology.json";

export interface RegionFeatureProperties {
  code: string;
  countryCode: string;
  name: string;
}

type RegionsTopology = Topology<Record<string, GeometryCollection<RegionFeatureProperties>>>;

const topology = rawTopology as unknown as RegionsTopology;
const featureCollectionCache = new Map<string, FeatureCollection<Geometry, RegionFeatureProperties>>();

export function getCountryRegionsGeoJson(
  countryCode: string,
): FeatureCollection<Geometry, RegionFeatureProperties> | null {
  const cached = featureCollectionCache.get(countryCode);
  if (cached) {
    return cached;
  }

  const object = topology.objects[countryCode];
  if (!object) {
    return null;
  }

  const decoded = feature(topology, object) as FeatureCollection<Geometry, RegionFeatureProperties>;
  featureCollectionCache.set(countryCode, decoded);
  return decoded;
}

export function hasRegionPolygons(countryCode: string): boolean {
  return Boolean(topology.objects[countryCode]);
}
