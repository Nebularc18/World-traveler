import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map as MapLibreMap,
  type CameraRef,
  type FilterSpecification,
  type LngLatBounds,
  type MapRef,
  type PressEventWithFeatures,
  type StyleSpecification,
} from "@maplibre/maplibre-react-native";
import type { DataDrivenPropertyValueSpecification } from "@maplibre/maplibre-gl-style-spec";
import type { FeatureCollection, Geometry } from "geojson";
import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { type NativeSyntheticEvent, Pressable, StyleSheet, View } from "react-native";

import { getCountryRegionsGeoJson, type RegionFeatureProperties } from "../data/regionMap";
import { WORLD_MAP_GEOJSON } from "../data/worldMap";
import { useThemePreference } from "../hooks/useThemePreference";
import type { CountryStatusMap, RegionStatusMap } from "../theme/types";
import { getCountryMapBounds } from "../utils/countryMapBounds";

interface WorldMapProps {
  selectedCode: string | null;
  statuses: CountryStatusMap;
  regionStatuses?: RegionStatusMap;
  activeRegionCountryCode?: string | null;
  onCountryPress: (code: string) => void;
  onRegionPress?: (regionCode: string) => void;
  focusTarget?: { code: string } | null;
  onReset?: () => void;
  immersive?: boolean;
  showResetButton?: boolean;
  showZoomControls?: boolean;
}

export interface WorldMapHandle {
  reset: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

const WORLD_BOUNDS: LngLatBounds = [-180, -85, 180, 85];
const MIN_ZOOM = 0;
const MAX_ZOOM = 12;
const ZOOM_STEP = 0.85;
const SOURCE_ID = "world-countries";
const COUNTRY_FILL_LAYER_ID = "country-fills";
const COUNTRY_STROKE_LAYER_ID = "country-strokes";
const SELECTED_COUNTRY_LAYER_ID = "selected-country-stroke";
const REGION_SOURCE_ID = "country-regions";
const REGION_FILL_LAYER_ID = "region-fills";
const REGION_STROKE_LAYER_ID = "region-strokes";

function buildBlankMapStyle(oceanColor: string): StyleSpecification {
  return {
    version: 8,
    sources: {},
    layers: [
      {
        id: "background",
        type: "background",
        paint: {
          "background-color": oceanColor,
        },
      },
    ],
  };
}

function buildStatusFillColor(
  statuses: Partial<Record<string, "visited" | "wishlisted">>,
  colors: {
    unmarked: string;
    visited: string;
    wishlisted: string;
  },
): DataDrivenPropertyValueSpecification<string> {
  const visitedCodes = Object.entries(statuses)
    .filter(([, status]) => status === "visited")
    .map(([code]) => code);
  const wishlistedCodes = Object.entries(statuses)
    .filter(([, status]) => status === "wishlisted")
    .map(([code]) => code);

  const expression: unknown[] = ["match", ["get", "code"]];

  if (visitedCodes.length > 0) {
    expression.push(visitedCodes, colors.visited);
  }

  if (wishlistedCodes.length > 0) {
    expression.push(wishlistedCodes, colors.wishlisted);
  }

  expression.push(colors.unmarked);
  return expression.length > 3
    ? (expression as DataDrivenPropertyValueSpecification<string>)
    : colors.unmarked;
}

function getPressedFeatureCode(event: NativeSyntheticEvent<PressEventWithFeatures>) {
  const feature = event.nativeEvent.features.find((candidate) => {
    const code = candidate.properties?.code;
    return typeof code === "string" && code.length > 0;
  });
  const code = feature?.properties?.code;

  return typeof code === "string" ? code : null;
}

interface CountrySourceLayersProps {
  fillColor: DataDrivenPropertyValueSpecification<string>;
  isDark: boolean;
  mapStrokeColor: string;
  dimmed: boolean;
  hiddenCountryCode: string | null;
  onPress: (event: NativeSyntheticEvent<PressEventWithFeatures>) => void;
}

const CountrySourceLayers = memo(function CountrySourceLayers({
  fillColor,
  isDark,
  mapStrokeColor,
  dimmed,
  hiddenCountryCode,
  onPress,
}: CountrySourceLayersProps) {
  const fillFilter = useMemo<FilterSpecification | undefined>(
    () => (hiddenCountryCode ? ["!=", ["get", "code"], hiddenCountryCode] : undefined),
    [hiddenCountryCode],
  );

  return (
    <GeoJSONSource
      data={WORLD_MAP_GEOJSON}
      hitbox={{ top: 12, right: 12, bottom: 12, left: 12 }}
      id={SOURCE_ID}
      onPress={onPress}
      tolerance={0.15}
    >
      <Layer
        filter={fillFilter}
        id={COUNTRY_FILL_LAYER_ID}
        layout={{ "fill-sort-key": ["case", ["==", ["get", "territory"], true], 1, 0] }}
        paint={{
          "fill-color": fillColor,
          "fill-opacity": dimmed ? 0.42 : 1,
        }}
        source={SOURCE_ID}
        type="fill"
      />
      <Layer
        id={COUNTRY_STROKE_LAYER_ID}
        paint={{
          "line-color": mapStrokeColor,
          "line-opacity": dimmed ? 0.35 : isDark ? 0.9 : 0.62,
          "line-width": isDark
            ? ["interpolate", ["linear"], ["zoom"], 0, 0.5, 3, 1, 6, 1.65]
            : ["interpolate", ["linear"], ["zoom"], 0, 0.35, 3, 0.8, 6, 1.4],
        }}
        source={SOURCE_ID}
        type="line"
      />
    </GeoJSONSource>
  );
});

interface RegionSourceLayersProps {
  data: FeatureCollection<Geometry, RegionFeatureProperties>;
  fillColor: DataDrivenPropertyValueSpecification<string>;
  strokeColor: string;
  isDark: boolean;
  onPress: (event: NativeSyntheticEvent<PressEventWithFeatures>) => void;
}

const RegionSourceLayers = memo(function RegionSourceLayers({
  data,
  fillColor,
  strokeColor,
  isDark,
  onPress,
}: RegionSourceLayersProps) {
  return (
    <GeoJSONSource
      data={data}
      hitbox={{ top: 10, right: 10, bottom: 10, left: 10 }}
      id={REGION_SOURCE_ID}
      onPress={onPress}
      tolerance={0.1}
    >
      <Layer
        id={REGION_FILL_LAYER_ID}
        paint={{
          "fill-color": fillColor,
          "fill-opacity": 1,
        }}
        source={REGION_SOURCE_ID}
        type="fill"
      />
      <Layer
        id={REGION_STROKE_LAYER_ID}
        paint={{
          "line-color": strokeColor,
          "line-opacity": isDark ? 0.95 : 0.8,
          "line-width": ["interpolate", ["linear"], ["zoom"], 2, 0.75, 5, 1.4, 8, 2.2],
        }}
        source={REGION_SOURCE_ID}
        type="line"
      />
    </GeoJSONSource>
  );
});

function WorldMapComponent(
  {
    selectedCode,
    statuses,
    regionStatuses,
    activeRegionCountryCode = null,
    onCountryPress,
    onRegionPress,
    focusTarget,
    onReset,
    immersive = false,
    showResetButton = true,
    showZoomControls = true,
  }: WorldMapProps,
  ref: React.ForwardedRef<WorldMapHandle>,
) {
  const { theme } = useThemePreference();
  const cameraRef = useRef<CameraRef>(null);
  const mapRef = useRef<MapRef>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  const effectiveFocusCode = activeRegionCountryCode ?? focusTarget?.code ?? null;

  useEffect(() => {
    if (!isMapReady || !effectiveFocusCode) {
      return;
    }
    const feature = WORLD_MAP_GEOJSON.features.find(({ properties }) => properties.code === effectiveFocusCode);
    const bounds = feature && getCountryMapBounds(effectiveFocusCode, feature.geometry);
    if (bounds) {
      cameraRef.current?.fitBounds(bounds, {
        duration: 450,
        padding: { top: 96, right: 32, bottom: 112, left: 32 },
      });
    }
  }, [effectiveFocusCode, focusTarget, isMapReady]);

  const mapStyle = useMemo(() => buildBlankMapStyle(theme.colors.mapOcean), [theme.colors.mapOcean]);
  const fillColor = useMemo(
    () =>
      buildStatusFillColor(statuses, {
        unmarked: theme.colors.mapUnmarked,
        visited: theme.colors.mapVisited,
        wishlisted: theme.colors.mapWishlisted,
      }),
    [statuses, theme.colors.mapUnmarked, theme.colors.mapVisited, theme.colors.mapWishlisted],
  );

  const activeRegionGeoJson = useMemo(
    () => (activeRegionCountryCode ? getCountryRegionsGeoJson(activeRegionCountryCode) : null),
    [activeRegionCountryCode],
  );

  const activeCountryRegionStatuses = useMemo(() => {
    if (!activeRegionCountryCode || !regionStatuses || !activeRegionGeoJson) {
      return {};
    }
    const subset: RegionStatusMap = {};
    for (const feature of activeRegionGeoJson.features) {
      const code = feature.properties.code;
      const status = regionStatuses[code];
      if (status) {
        subset[code] = status;
      }
    }
    return subset;
  }, [activeRegionCountryCode, activeRegionGeoJson, regionStatuses]);

  const regionFillColor = useMemo(
    () =>
      buildStatusFillColor(activeCountryRegionStatuses, {
        unmarked: theme.colors.mapUnmarked,
        visited: theme.colors.mapVisited,
        wishlisted: theme.colors.mapWishlisted,
      }),
    [activeCountryRegionStatuses, theme.colors.mapUnmarked, theme.colors.mapVisited, theme.colors.mapWishlisted],
  );

  const highlightedCode = activeRegionCountryCode ?? selectedCode;
  const selectedFilter = useMemo<FilterSpecification | null>(
    () => (highlightedCode ? ["==", ["get", "code"], highlightedCode] : null),
    [highlightedCode],
  );

  const resetView = useCallback(() => {
    if (!cameraRef.current) {
      return;
    }

    try {
      cameraRef.current.fitBounds(WORLD_BOUNDS, {
        duration: 300,
        padding: {
          top: 24,
          right: 16,
          bottom: 24,
          left: 16,
        },
      });
    } catch {
      // MapLibre can reject camera changes before the native map is ready.
    }
  }, []);

  const changeZoom = useCallback(async (delta: number) => {
    if (!mapRef.current || !cameraRef.current) {
      return;
    }

    try {
      const currentZoom = await mapRef.current.getZoom();
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, currentZoom + delta));
      cameraRef.current.zoomTo(nextZoom, { duration: 180 });
    } catch {
      // Ignore zoom requests before MapLibre has finished wiring native refs.
    }
  }, []);

  useImperativeHandle(ref, () => ({
    reset: resetView,
    zoomIn: () => {
      void changeZoom(ZOOM_STEP);
    },
    zoomOut: () => {
      void changeZoom(-ZOOM_STEP);
    },
  }), [changeZoom, resetView]);

  const handleCountryPress = useCallback(
    (event: NativeSyntheticEvent<PressEventWithFeatures>) => {
      const code = getPressedFeatureCode(event);

      if (code) {
        onCountryPress(code);
      }
    },
    [onCountryPress],
  );

  const handleRegionPress = useCallback(
    (event: NativeSyntheticEvent<PressEventWithFeatures>) => {
      const code = getPressedFeatureCode(event);

      if (code && onRegionPress) {
        onRegionPress(code);
      }
    },
    [onRegionPress],
  );

  return (
    <View
      style={[
        styles.container,
        immersive ? styles.immersiveContainer : styles.card,
        {
          backgroundColor: theme.colors.mapOcean,
          borderColor: immersive ? "transparent" : theme.colors.border,
        },
      ]}
    >
      <MapLibreMap
        attribution={false}
        compass={false}
        doubleTapHoldZoom={false}
        doubleTapZoom={false}
        dragPan
        logo={false}
        mapStyle={mapStyle}
        onDidFinishLoadingMap={() => setIsMapReady(true)}
        ref={mapRef}
        scaleBar={false}
        style={styles.map}
        touchPitch={false}
        touchRotate={false}
        touchZoom
      >
        <Camera
          initialViewState={{
            bounds: WORLD_BOUNDS,
            padding: {
              top: 24,
              right: 16,
              bottom: 24,
              left: 16,
            },
          }}
          maxZoom={MAX_ZOOM}
          minZoom={MIN_ZOOM}
          ref={cameraRef}
        />
        <CountrySourceLayers
          dimmed={Boolean(activeRegionGeoJson)}
          fillColor={fillColor}
          hiddenCountryCode={activeRegionGeoJson ? activeRegionCountryCode : null}
          isDark={theme.isDark}
          mapStrokeColor={theme.colors.mapStroke}
          onPress={handleCountryPress}
        />
        {activeRegionGeoJson ? (
          <RegionSourceLayers
            data={activeRegionGeoJson}
            fillColor={regionFillColor}
            isDark={theme.isDark}
            onPress={handleRegionPress}
            strokeColor={theme.colors.mapStroke}
          />
        ) : null}
        {selectedFilter ? (
          <Layer
            filter={selectedFilter}
            id={SELECTED_COUNTRY_LAYER_ID}
            paint={{
              "line-color": theme.colors.mapSelection,
              "line-width": ["interpolate", ["linear"], ["zoom"], 0, 1.2, 3, 2.4, 6, 4],
            }}
            source={SOURCE_ID}
            type="line"
          />
        ) : null}
      </MapLibreMap>

      {showResetButton || showZoomControls ? (
        <View style={styles.controlsColumn}>
          {showResetButton ? (
            <Pressable
              accessibilityHint="Resets the map to its default zoom and position"
              accessibilityLabel="Reset map view"
              accessibilityRole="button"
              accessible
              onPress={() => {
                resetView();
                onReset?.();
              }}
              style={[
                styles.controlButton,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <MaterialCommunityIcons color={theme.colors.text} name="fit-to-screen-outline" size={20} />
            </Pressable>
          ) : null}

          {showZoomControls ? (
            <View
              style={[
                styles.zoomGroup,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Pressable
                accessibilityLabel="Zoom in"
                accessibilityRole="button"
                onPress={() => void changeZoom(ZOOM_STEP)}
                style={styles.zoomButton}
              >
                <MaterialCommunityIcons color={theme.colors.text} name="plus" size={20} />
              </Pressable>
              <View style={[styles.zoomDivider, { backgroundColor: theme.colors.border }]} />
              <Pressable
                accessibilityLabel="Zoom out"
                accessibilityRole="button"
                onPress={() => void changeZoom(-ZOOM_STEP)}
                style={styles.zoomButton}
              >
                <MaterialCommunityIcons color={theme.colors.text} name="minus" size={20} />
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const ForwardedWorldMap = forwardRef(WorldMapComponent);
ForwardedWorldMap.displayName = "WorldMap";

export const WorldMap = memo(ForwardedWorldMap);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: "hidden",
    position: "relative",
  },
  card: {
    borderRadius: 28,
    borderWidth: 1,
    minHeight: 360,
  },
  immersiveContainer: {
    borderRadius: 0,
    borderWidth: 0,
    minHeight: 0,
  },
  map: {
    flex: 1,
  },
  controlsColumn: {
    gap: 10,
    position: "absolute",
    right: 16,
    top: 20,
  },
  controlButton: {
    alignItems: "center",
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  zoomGroup: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: "hidden",
    width: 44,
  },
  zoomButton: {
    alignItems: "center",
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  zoomDivider: {
    height: 1,
    width: "100%",
  },
});
