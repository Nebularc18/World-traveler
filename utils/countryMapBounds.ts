import type { LngLatBounds } from "@maplibre/maplibre-react-native";
import type { Geometry, Position } from "geojson";

const MAX_MAP_LATITUDE = 85;

function ringAreaAndBounds(ring: Position[]) {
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
  return { area: Math.abs(area), west, south, east, north };
}

function getLargestPolygon(geometry: Geometry): {
  polygon: Position[][];
  bounds: LngLatBounds;
  offset: number;
} | null {
  if (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon") {
    return null;
  }

  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  let largestArea = 0;
  let best: { polygon: Position[][]; bounds: LngLatBounds; offset: number } | null = null;
  // Focus the main landmass so distant overseas islands don't zoom the camera out.
  for (const polygon of polygons) {
    const [ring] = polygon;
    if (!ring?.length) {
      continue;
    }

    const { area, west, south, east, north } = ringAreaAndBounds(ring);
    if (area > largestArea) {
      largestArea = area;
      const midpoint = (west + east) / 2;
      const offset = 360 * Math.floor((midpoint + 180) / 360);
      best = {
        polygon,
        offset,
        bounds: [
          Math.max(-180, west - offset),
          Math.max(-MAX_MAP_LATITUDE, south),
          Math.min(180, east - offset),
          Math.min(MAX_MAP_LATITUDE, north),
        ],
      };
    }
  }
  return best;
}

function isPointInRing(lng: number, lat: number, ring: Position[], offset: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0] - offset;
    const yi = ring[i][1];
    const xj = ring[j][0] - offset;
    const yj = ring[j][1];
    const intersects = (yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

export function isPointInPolygonRings(
  lng: number,
  lat: number,
  polygon: Position[][],
  offset = 0,
): boolean {
  const [outer, ...holes] = polygon;
  if (!outer?.length || !isPointInRing(lng, lat, outer, offset)) {
    return false;
  }
  return !holes.some((hole) => hole.length > 0 && isPointInRing(lng, lat, hole, offset));
}

function collectScanlineIntersections(lat: number, ring: Position[], offset: number): number[] {
  const xs: number[] = [];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0] - offset;
    const yi = ring[i][1];
    const xj = ring[j][0] - offset;
    const yj = ring[j][1];
    if ((yi > lat) !== (yj > lat)) {
      xs.push(((xj - xi) * (lat - yi)) / (yj - yi) + xi);
    }
  }
  return xs;
}

export function getCountryMapBounds(code: string, geometry: Geometry): LngLatBounds | null {
  if (code === "AQ") {
    // Frame the peninsula and mainland that can be shown in Mercator.
    return [-90, -MAX_MAP_LATITUDE, 0, -62];
  }
  return getLargestPolygon(geometry)?.bounds ?? null;
}

export function getGeometryLabelPoint(code: string, geometry: Geometry): [number, number] | null {
  if (code === "AQ") {
    return [-45, -76];
  }
  const largest = getLargestPolygon(geometry);
  if (!largest) {
    return null;
  }
  const { polygon, bounds, offset } = largest;
  const [west, south, east, north] = bounds;
  const centerLng = (west + east) / 2;
  const centerLat = (south + north) / 2;
  if (isPointInPolygonRings(centerLng, centerLat, polygon, offset)) {
    return [centerLng, centerLat];
  }

  // Scan horizontal slices inside the polygon to find the widest interior span (handles concave shapes and holes).
  let bestPoint: [number, number] | null = null;
  let bestSpan = -1;
  const slices = 9;
  for (let step = 1; step <= slices; step++) {
    const lat = south + ((north - south) * step) / (slices + 1);
    const xs = polygon.flatMap((ring) => collectScanlineIntersections(lat, ring, offset)).sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const span = xs[i + 1] - xs[i];
      const midLng = (xs[i] + xs[i + 1]) / 2;
      if (span > bestSpan && isPointInPolygonRings(midLng, lat, polygon, offset)) {
        bestSpan = span;
        bestPoint = [Math.max(-180, Math.min(180, midLng)), Math.max(-MAX_MAP_LATITUDE, Math.min(MAX_MAP_LATITUDE, lat))];
      }
    }
  }

  return bestPoint ?? [centerLng, centerLat];
}
