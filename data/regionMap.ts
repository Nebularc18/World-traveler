import type { Feature, FeatureCollection, Geometry } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

import { regionsByCode } from "./regions";

export interface RegionFeatureProperties {
  code: string;
  countryCode: string;
  name: string;
}

type RegionsTopology = Topology<Record<string, GeometryCollection>>;

const REGION_POLYGON_COUNTRIES = new Set<string>(["AD","AE","AF","AG","AL","AM","AO","AR","AT","AU","AZ","BA","BB","BD","BE","BF","BG","BH","BI","BJ","BN","BO","BR","BS","BT","BW","BY","BZ","CA","CD","CF","CG","CH","CI","CL","CM","CN","CO","CR","CU","CV","CY","CZ","DE","DJ","DK","DM","DO","DZ","EC","EE","EG","ER","ES","ET","FI","FJ","FM","FR","GA","GB","GD","GE","GH","GM","GN","GQ","GR","GT","GW","GY","HN","HR","HT","HU","ID","IE","IL","IN","IQ","IR","IS","IT","JM","JO","JP","KE","KG","KH","KM","KN","KP","KR","KW","KZ","LA","LB","LC","LI","LK","LR","LS","LT","LU","LV","LY","MA","MD","ME","MG","MH","MK","ML","MM","MN","MR","MT","MU","MV","MW","MX","MY","MZ","NA","NE","NG","NI","NL","NO","NP","NR","NZ","OM","PA","PE","PG","PH","PK","PL","PS","PT","PW","PY","QA","RO","RS","RU","RW","SA","SB","SC","SD","SE","SG","SI","SK","SL","SM","SN","SO","SR","SS","ST","SV","SY","SZ","TD","TG","TH","TJ","TL","TM","TN","TO","TR","TT","TZ","UA","UG","US","UY","UZ","VC","VE","VN","VU","WS","YE","ZA","ZM","ZW"]);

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
  if (!REGION_POLYGON_COUNTRIES.has(countryCode)) {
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
  return REGION_POLYGON_COUNTRIES.has(countryCode);
}
