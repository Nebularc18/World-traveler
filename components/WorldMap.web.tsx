import Icon from "@expo/vector-icons/MaterialCommunityIcons";
import { Map as LibreMap, Marker, type GeoJSONSource } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { memo, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { Pressable, Text, View } from "react-native";

import { getCountryRegionsGeoJson } from "../data/regionMap";
import { WORLD_MAP_GEOJSON } from "../data/worldMap";
import { WORLD_COUNTRY_BOUNDS } from "../data/worldMapMeta";
import { useMapTheme } from "../hooks/useAtlas";
import type { CountryStatusMap, RegionStatusMap } from "../theme/types";
import { visibleMapLabels } from "../utils/mapLabels";
import { buildStatusFillColor } from "../utils/mapFill";

export interface WorldMapHandle {
  reset: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

interface WorldMapProps {
  ref?: Ref<WorldMapHandle>;
  selectedCode: string | null;
  statuses: CountryStatusMap;
  homeCountry?: string | null;
  regionStatuses?: RegionStatusMap;
  activeRegionCountryCode?: string | null;
  onCountryPress: (code: string) => void;
  onRegionPress?: (regionCode: string) => void;
  focusTarget?: { code: string } | null;
  onReset?: () => void;
  immersive?: boolean;
  showLabels?: boolean;
  showResetButton?: boolean;
  showZoomControls?: boolean;
}

function world(width: number, height: number) {
  const scale = Math.min(Math.max(256, width), Math.max(height - 160, 260) * 1.45) / 512;
  return { center: [0, 12] as [number, number], zoom: Math.log2(scale), bearing: 0, pitch: 0 };
}
const empty = { type: "FeatureCollection" as const, features: [] };

export const WorldMap = memo(function WorldMap({
  ref,
  selectedCode,
  statuses,
  homeCountry,
  regionStatuses,
  activeRegionCountryCode,
  onCountryPress,
  onRegionPress,
  focusTarget,
  onReset,
  showResetButton = true,
  showLabels = true,
}: WorldMapProps) {
  const theme = useMapTheme();
  const { colors } = theme;
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<LibreMap | null>(null);
  const [failed, setFailed] = useState(false);
  useImperativeHandle(
    ref,
    () => ({
      reset: () => {
        if (map) map.easeTo(world(map.getContainer().clientWidth, map.getContainer().clientHeight));
      },
      zoomIn: () => map?.zoomIn(),
      zoomOut: () => map?.zoomOut(),
    }),
    [map],
  );

  useEffect(() => {
    const node = container.current;
    if (!node) return;
    let instance: LibreMap;
    try {
      instance = new LibreMap({
        container: node,
        ...world(node.clientWidth, node.clientHeight),
        renderWorldCopies: false,
        attributionControl: false,
        minZoom: -1,
        style: {
          version: 8,
          sources: {
            countries: { type: "geojson", data: WORLD_MAP_GEOJSON },
            regions: { type: "geojson", data: empty },
          },
          layers: [
            { id: "ocean", type: "background" },
            { id: "countries", type: "fill", source: "countries" },
            {
              id: "selection",
              type: "line",
              source: "countries",
              filter: ["==", "code", ""],
              paint: { "line-width": 2 },
            },
            { id: "regions", type: "fill", source: "regions" },
          ],
        },
      });
    } catch {
      setFailed(true);
      return;
    }
    instance.on("load", () => setMap(instance));
    const observer = new ResizeObserver(() => instance.resize());
    observer.observe(node);
    return () => {
      observer.disconnect();
      instance.remove();
    };
  }, []);

  useEffect(() => {
    if (!map) return;
    map.setPaintProperty("ocean", "background-color", colors.mapOcean);
    for (const layer of ["countries", "regions"]) {
      const fill = buildStatusFillColor(
        layer === "countries" ? statuses : (regionStatuses ?? {}),
        {
          visited: colors.mapVisited,
          unmarked: colors.mapUnmarked,
          wishlisted: colors.mapWishlisted,
          lived: colors.mapLived,
          transited: colors.mapTransited,
          home: colors.mapHome,
        },
        layer === "countries" ? homeCountry : null,
      );
      map.setPaintProperty(layer, "fill-color", fill);
      map.setPaintProperty(layer, "fill-outline-color", colors.mapStroke);
    }
    map.setPaintProperty("selection", "line-color", colors.mapSelection);
    map.setFilter("selection", ["==", "code", selectedCode ?? ""]);
  }, [colors, statuses, homeCountry, regionStatuses, selectedCode, map]);

  useEffect(() => {
    if (!map) return;
    const source = map.getSource<GeoJSONSource>("regions");
    source?.setData((activeRegionCountryCode && getCountryRegionsGeoJson(activeRegionCountryCode)) || empty);
  }, [activeRegionCountryCode, map]);

  useEffect(() => {
    if (!map) return;
    const subscription = map.on("click", (event) => {
      const [hit] = map.queryRenderedFeatures(event.point, {
        layers: activeRegionCountryCode ? ["regions", "countries"] : ["countries"],
      });
      if (!hit) return;
      if (hit.layer.id === "regions") onRegionPress?.(hit.properties.code);
      else onCountryPress(hit.properties.code);
    });
    return () => subscription.unsubscribe();
  }, [map, activeRegionCountryCode, onCountryPress, onRegionPress]);

  useEffect(() => {
    if (!map || !showLabels) return;
    const markers = new Map<string, Marker>();
    function refresh() {
      if (!map) return;
      const bounds = map.getBounds();
      const labels = visibleMapLabels(
        activeRegionCountryCode,
        [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
        map.getZoom(),
      );
      const visible = new Set(labels.map((label) => label.code));
      for (const [code, marker] of markers) {
        if (!visible.has(code)) {
          marker.remove();
          markers.delete(code);
        }
      }
      for (const label of labels) {
        if (markers.has(label.code)) continue;
        const element = document.createElement("span");
        element.textContent = label.name;
        Object.assign(element.style, {
          pointerEvents: "none",
          whiteSpace: "nowrap",
          fontSize: "12px",
          padding: "2px 6px",
          borderRadius: "10px",
          color: colors.text,
          backgroundColor: colors.surface,
        });
        markers.set(label.code, new Marker({ element }).setLngLat(label.lngLat).addTo(map));
      }
    }
    refresh();
    const subscription = map.on("moveend", refresh);
    return () => {
      subscription.unsubscribe();
      markers.forEach((marker) => marker.remove());
    };
  }, [map, showLabels, activeRegionCountryCode, colors]);

  useEffect(() => {
    if (!map || !focusTarget) return;
    const bounds = WORLD_COUNTRY_BOUNDS[focusTarget.code];
    if (bounds)
      map.fitBounds(bounds, {
        padding: { top: 82, bottom: 150, left: 24, right: 24 },
        maxZoom: 10,
        duration: 500,
      });
  }, [map, focusTarget]);

  return (
    <View style={{ flex: 1 }}>
      <div ref={container} style={{ position: "absolute", inset: 0, opacity: map ? 1 : 0 }} />
      {failed ? (
        <Text style={{ margin: "auto", padding: 32, color: colors.text }}>
          WebGL is unavailable. Use Countries to browse and edit your travels.
        </Text>
      ) : !showResetButton ? null : (
        <View style={{ position: "absolute", top: 20, right: 14, gap: 6 }}>
          {(["Reset map", "Zoom in", "Zoom out"] as const).map((label, i) => (
            <Pressable
              key={label}
              accessibilityLabel={label}
              accessibilityRole="button"
              style={{ padding: 11, backgroundColor: colors.surface, borderRadius: 24 }}
              onPress={() => {
                if (i === 0) {
                  if (map) map.easeTo(world(map.getContainer().clientWidth, map.getContainer().clientHeight));
                  onReset?.();
                } else if (i === 1) map?.zoomIn();
                else map?.zoomOut();
              }}
            >
              <Icon name={i === 0 ? "earth" : i === 1 ? "plus" : "minus"} size={22} color={colors.primary} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
});
