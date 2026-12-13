import type { LngLatBounds } from "@maplibre/maplibre-react-native";
import { getCountryRegionsGeoJson } from "../data/regionMap";
import { WORLD_COUNTRY_LABEL_POINTS, type PrecomputedMapLabelPoint as MapLabelPoint } from "../data/worldMapMeta";
import { getCountryMapBounds, getGeometryLabelPoint } from "./countryMapBounds";

export const COUNTRY_LABEL_MIN_ZOOM = 1.8;
const REGION_LABEL_MIN_ZOOM = 2.2;
const MAX_VISIBLE_LABELS = 24;
const REGION_LABEL_POINTS_CACHE = new Map<string, MapLabelPoint[]>();
function regionLabels(
  activeRegionCountryCode: string,
  activeRegionGeoJson: NonNullable<ReturnType<typeof getCountryRegionsGeoJson>>,
) {
  const cached = REGION_LABEL_POINTS_CACHE.get(activeRegionCountryCode);
  if (cached) {
    return cached;
  }
  const points = activeRegionGeoJson.features
    .flatMap((feature) => {
      const lngLat = getGeometryLabelPoint(feature.properties.code, feature.geometry);
      if (!lngLat) {
        return [];
      }
      const bounds = getCountryMapBounds(feature.properties.code, feature.geometry);
      const priority = bounds ? Math.abs((bounds[2] - bounds[0]) * (bounds[3] - bounds[1])) : 0;
      return [{ code: feature.properties.code, name: feature.properties.name, lngLat, priority }];
    })
    .sort((left, right) => right.priority - left.priority);
  REGION_LABEL_POINTS_CACHE.set(activeRegionCountryCode, points);
  return points;
}
function selectVisibleLabels(
  candidates: readonly MapLabelPoint[],
  bounds: LngLatBounds,
  zoom: number,
): MapLabelPoint[] {
  const [west, south, east, north] = bounds;
  const minLngGap = 34 / Math.pow(2, zoom);
  const minLatGap = 16 / Math.pow(2, zoom);
  const selected: MapLabelPoint[] = [];

  for (const candidate of candidates) {
    const [lng, lat] = candidate.lngLat;
    const inLongitude = west <= east ? lng >= west && lng <= east : lng >= west || lng <= east;
    if (!inLongitude || lat < south || lat > north) {
      continue;
    }
    const overlaps = selected.some(
      (existing) =>
        Math.abs(existing.lngLat[0] - lng) < minLngGap && Math.abs(existing.lngLat[1] - lat) < minLatGap,
    );
    if (overlaps) {
      continue;
    }
    selected.push(candidate);
    if (selected.length >= MAX_VISIBLE_LABELS) {
      break;
    }
  }

  return selected;
}

export function visibleMapLabels(code: string | null | undefined, bounds: LngLatBounds, zoom: number) {
  if (zoom < COUNTRY_LABEL_MIN_ZOOM) return [];
  const regions = code && getCountryRegionsGeoJson(code);
  if (code && regions) {
    return zoom < REGION_LABEL_MIN_ZOOM ? [] : selectVisibleLabels(regionLabels(code, regions), bounds, zoom);
  }
  return selectVisibleLabels(WORLD_COUNTRY_LABEL_POINTS, bounds, zoom);
}
