import fs from "node:fs";
import path from "node:path";

import * as topojsonClient from "topojson-client";
import * as topojsonServer from "topojson-server";
import * as topojsonSimplify from "topojson-simplify";

const countriesFile = fs.readFileSync(path.resolve(process.cwd(), "data/countries.ts"), "utf8");
const trackedCountryCodes = new Set(
  [...countriesFile.matchAll(/"code": "([A-Z]{2})"/g)].map((match) => match[1]),
);

const NATURAL_EARTH_ADMIN1_URL =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson";
const cacheDir = path.resolve(process.cwd(), ".cache");
const cachePath = path.join(cacheDir, "ne_10m_admin_1_states_provinces.geojson");
const outputDir = path.resolve(process.cwd(), "data");

const NAME_OVERRIDES = {
  "SE-T": "Örebro",
};

const PLURAL_OVERRIDES = {
  county: "counties",
  municipality: "municipalities",
  territory: "territories",
  parish: "parishes",
  city: "cities",
  dependency: "dependencies",
  governorate: "governorates",
  province: "provinces",
  state: "states",
  prefecture: "prefectures",
  region: "regions",
  canton: "cantons",
  department: "departments",
  district: "districts",
  oblast: "oblasts",
  voivodeship: "voivodeships",
  emirate: "emirates",
  atoll: "atolls",
  island: "islands",
  division: "divisions",
  ward: "wards",
  commune: "communes",
  borough: "boroughs",
  entity: "entities",
};

function pluralizeDivisionType(singular) {
  const cleaned = singular.trim().toLowerCase();
  if (!cleaned) {
    return "regions";
  }
  if (PLURAL_OVERRIDES[cleaned]) {
    return PLURAL_OVERRIDES[cleaned];
  }
  if (cleaned.endsWith("y") && !/[aeiou]y$/.test(cleaned)) {
    return `${cleaned.slice(0, -1)}ies`;
  }
  if (/(s|sh|ch|x|z)$/.test(cleaned)) {
    return `${cleaned}es`;
  }
  return `${cleaned}s`;
}

function normalizeDivisionType(rawType) {
  if (typeof rawType !== "string") {
    return "Region";
  }
  const primary = rawType.split("|")[0].trim();
  if (!primary || primary === "-99" || primary.length > 24) {
    return "Region";
  }
  return primary;
}

function resolveCountryDivisionLabel(types) {
  const counts = new Map();
  for (const rawType of types) {
    const normalized = normalizeDivisionType(rawType);
    counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
  }
  let bestType = "Region";
  let bestCount = -1;
  for (const [type, count] of counts.entries()) {
    if (count > bestCount) {
      bestType = type;
      bestCount = count;
    }
  }
  const plural = pluralizeDivisionType(bestType);
  return {
    singular: bestType,
    plural: plural.charAt(0).toUpperCase() + plural.slice(1),
  };
}

function isValidIsoSubdivisionCode(value) {
  return (
    typeof value === "string" &&
    /^[A-Z]{2}-[A-Z0-9]{1,4}$/.test(value) &&
    !value.includes("~") &&
    value !== "-99"
  );
}

async function loadSourceGeoJson() {
  if (!fs.existsSync(cachePath)) {
    fs.mkdirSync(cacheDir, { recursive: true });
    console.log(`Downloading Natural Earth Admin 1 GeoJSON to ${cachePath}...`);
    const response = await fetch(NATURAL_EARTH_ADMIN1_URL);
    if (!response.ok) {
      throw new Error(`Failed to download Natural Earth Admin 1 dataset: HTTP ${response.status}`);
    }
    const text = await response.text();
    fs.writeFileSync(cachePath, text);
  }
  return JSON.parse(fs.readFileSync(cachePath, "utf8"));
}

async function main() {
  const source = await loadSourceGeoJson();
  const groupedByCountry = new Map();

  for (const feat of source.features) {
    const countryCode = feat.properties?.iso_a2;
    if (!trackedCountryCodes.has(countryCode) || !feat.geometry) {
      continue;
    }
    if (feat.geometry.type !== "Polygon" && feat.geometry.type !== "MultiPolygon") {
      continue;
    }
    if (countryCode === "AQ") {
      continue;
    }
    const rawName = feat.properties?.name || feat.properties?.name_en || feat.properties?.gn_name;
    if (typeof rawName !== "string" || !rawName.trim()) {
      continue;
    }
    if (!groupedByCountry.has(countryCode)) {
      groupedByCountry.set(countryCode, []);
    }
    groupedByCountry.get(countryCode).push(feat);
  }

  const allRegions = [];
  const divisionLabelsByCountry = {};
  const topologyObjectsInput = {};
  const usedGlobalCodes = new Set();

  for (const [countryCode, rawFeatures] of [...groupedByCountry.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    // Skip single-unit city-states / microstates that have no meaningful subdivisions.
    if (rawFeatures.length < 2) {
      continue;
    }

    const isoCodeCounts = new Map();
    for (const feat of rawFeatures) {
      const isoCode = feat.properties?.iso_3166_2;
      if (isValidIsoSubdivisionCode(isoCode)) {
        isoCodeCounts.set(isoCode, (isoCodeCounts.get(isoCode) ?? 0) + 1);
      }
    }

    const countryRegions = [];
    const countryFeatures = [];
    const types = [];

    for (const feat of rawFeatures) {
      const isoCode = feat.properties?.iso_3166_2;
      const adm1Code = String(feat.properties?.adm1_code ?? "").trim();
      let code =
        isValidIsoSubdivisionCode(isoCode) && isoCodeCounts.get(isoCode) === 1
          ? isoCode
          : `${countryCode}-${adm1Code.replace(/[^A-Za-z0-9]/g, "")}`;

      let suffix = 2;
      while (usedGlobalCodes.has(code)) {
        code = `${countryCode}-${adm1Code.replace(/[^A-Za-z0-9]/g, "")}-${suffix}`;
        suffix += 1;
      }
      usedGlobalCodes.add(code);

      const rawName = (feat.properties?.name || feat.properties?.name_en || feat.properties?.gn_name).trim();
      const name = NAME_OVERRIDES[code] ?? rawName;
      const type = normalizeDivisionType(feat.properties?.type_en);
      types.push(type);

      const record = {
        code,
        countryCode,
        name,
        type,
      };
      countryRegions.push(record);
      countryFeatures.push({
        type: "Feature",
        id: code,
        properties: {},
        geometry: feat.geometry,
      });
    }

    countryRegions.sort((a, b) => a.name.localeCompare(b.name));
    allRegions.push(...countryRegions);
    divisionLabelsByCountry[countryCode] = resolveCountryDivisionLabel(types);
    topologyObjectsInput[countryCode] = {
      type: "FeatureCollection",
      features: countryFeatures,
    };
  }

  // Build shared-arc simplified & quantized TopoJSON so adjacent counties have zero gaps.
  const rawTopology = topojsonServer.topology(topologyObjectsInput);
  const presimplified = topojsonSimplify.presimplify(rawTopology);
  const minWeight = topojsonSimplify.quantile(presimplified, 0.12);
  const simplified = topojsonSimplify.simplify(presimplified, minWeight);
  const compactTopology = topojsonClient.quantize(simplified, 1e4);

  // Strip empty properties from compact topology geometries (properties are hydrated from regionsByCode).
  const polygonCountryCodes = Object.keys(compactTopology.objects).sort();
  for (const countryCode of polygonCountryCodes) {
    compactTopology.objects[countryCode].geometries = compactTopology.objects[countryCode].geometries.map(
      ({ properties: _unused, ...rest }) => rest,
    );
  }

  const typeList = [];
  const typeIndexByName = new Map();
  const grouped = new Map();
  for (const region of allRegions) {
    let typeIndex = typeIndexByName.get(region.type);
    if (typeIndex === undefined) {
      typeIndex = typeList.length;
      typeIndexByName.set(region.type, typeIndex);
      typeList.push(region.type);
    }
    let list = grouped.get(region.countryCode);
    if (!list) {
      list = [];
      grouped.set(region.countryCode, list);
    }
    const prefix = `${region.countryCode}-`;
    const shortCode = region.code.startsWith(prefix) ? region.code.slice(prefix.length) : `=${region.code}`;
    list.push(`${shortCode}\t${region.name}\t${typeIndex}`);
  }
  const packedRegions = [...grouped.entries()].map(([cc, items]) => `${cc}\t${items.join("\t")}`).join("\n");

  const regionsTsContents = `export interface RegionRecord {
  code: string;
  countryCode: string;
  name: string;
  type: string;
}

export interface CountryDivisionLabel {
  singular: string;
  plural: string;
}

export const TOTAL_REGIONS_COUNT = ${allRegions.length};

export const countryDivisionLabels: Partial<Record<string, CountryDivisionLabel>> = JSON.parse(
  ${JSON.stringify(JSON.stringify(divisionLabelsByCountry))},
) as Partial<Record<string, CountryDivisionLabel>>;

const REGION_TYPES: readonly string[] = ${JSON.stringify(typeList)};
const PACKED_REGIONS = ${JSON.stringify(packedRegions)};

export const regions: RegionRecord[] = [];
export const regionsByCode: Record<string, RegionRecord> = {};
export const regionsByCountryCode: Partial<Record<string, RegionRecord[]>> = {};

for (const line of PACKED_REGIONS.split("\\n")) {
  if (!line) continue;
  const parts = line.split("\\t");
  const countryCode = parts[0];
  const prefix = \`\${countryCode}-\`;
  const list: RegionRecord[] = [];
  for (let i = 1; i + 2 < parts.length; i += 3) {
    const rawCode = parts[i];
    const code = rawCode.charCodeAt(0) === 61 ? rawCode.slice(1) : prefix + rawCode;
    const record: RegionRecord = {
      code,
      countryCode,
      name: parts[i + 1],
      type: REGION_TYPES[Number(parts[i + 2])],
    };
    list.push(record);
    regions.push(record);
    regionsByCode[code] = record;
  }
  regionsByCountryCode[countryCode] = list;
}

export function getRegionsForCountry(countryCode: string): RegionRecord[] {
  return regionsByCountryCode[countryCode] ?? [];
}

export function getCountryDivisionLabel(countryCode: string): CountryDivisionLabel {
  return countryDivisionLabels[countryCode] ?? { singular: "Region", plural: "Regions" };
}
`;

  const regionsTopologyDataContents =
    "// Auto-generated compact TopoJSON string for lazy decoding in data/regionMap.ts.\n" +
    `export const REGIONS_TOPOLOGY_JSON: string = ${JSON.stringify(JSON.stringify(compactTopology))};\n`;

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(path.join(outputDir, "regions.ts"), regionsTsContents);
  fs.writeFileSync(path.join(outputDir, "regionsTopologyData.ts"), regionsTopologyDataContents);

  const topoSizeMb = (fs.statSync(path.join(outputDir, "regionsTopologyData.ts")).size / (1024 * 1024)).toFixed(2);
  const regionsSizeKb = (fs.statSync(path.join(outputDir, "regions.ts")).size / 1024).toFixed(1);
  console.log(
    `Generated ${allRegions.length} regions across ${Object.keys(divisionLabelsByCountry).length} countries ` +
      `(data/regions.ts: ${regionsSizeKb} KB, data/regionsTopologyData.ts: ${topoSizeMb} MB)`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
