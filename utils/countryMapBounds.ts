import type { LngLatBounds } from "@maplibre/maplibre-react-native";
import type { Geometry } from "geojson";

const MAX_MAP_LATITUDE = 85;

export function getCountryMapBounds(code: string, geometry: Geometry): LngLatBounds | null {
  if (code === "AQ") {
    // Frame the peninsula and mainland that can be shown in Mercator.
    return [-90, -MAX_MAP_LATITUDE, 0, -62];
  }
  if (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon") {
    return null;
  }

  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  let largestArea = 0;
  let bounds: LngLatBounds | null = null;
  // Focus the main landmass so distant overseas islands don't zoom the camera out.
  for (const [ring] of polygons) {
    if (!ring?.length) {
      continue;
    }

    let west = Infinity;
    let south = Infinity;
    let east = -Infinity;
    let north = -Infinity;
    let area = 0;
    let [previousLongitude, previousLatitude] = ring[ring.length - 1];
    for (const [longitude, latitude] of ring) {
      area += previousLongitude * latitude - longitude * previousLatitude;
      previousLongitude = longitude;
      previousLatitude = latitude;
      west = Math.min(west, longitude);
      south = Math.min(south, latitude);
      east = Math.max(east, longitude);
      north = Math.max(north, latitude);
    }

    if (Math.abs(area) > largestArea) {
      largestArea = Math.abs(area);
      const midpoint = (west + east) / 2;
      const offset = 360 * Math.floor((midpoint + 180) / 360);
      bounds = [
        Math.max(-180, west - offset),
        Math.max(-MAX_MAP_LATITUDE, south),
        Math.min(180, east - offset),
        Math.min(MAX_MAP_LATITUDE, north),
      ];
    }
  }
  return bounds;
}

export function getGeometryLabelPoint(code: string, geometry: Geometry): [number, number] | null {
  const bounds = getCountryMapBounds(code, geometry);
  if (!bounds) {
    return null;
  }
  const [west, south, east, north] = bounds;
  return [(west + east) / 2, (south + north) / 2];
}
