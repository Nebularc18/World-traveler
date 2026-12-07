import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const countries = require("world-countries");
const worldAtlas = require("world-atlas/countries-50m.json");
const detailedWorldAtlas = require("world-atlas/countries-10m.json");

const outputDir = path.resolve(process.cwd(), "data");
const nonMemberObserverStateCodes = new Set(["PS", "VA"]);
const appSpecificCountryCodes = new Set(["AQ"]);

const { territories, disputes } = require("../data/territoryOptions.json");
const territoryTopology = require("../data/territoryTopology.json");
const territoryCodes = new Set(territories);
const atlasNamesByCode = new Map([
  ["NCY", "N. Cyprus"],
  ["SOL", "Somaliland"],
  ["XK", "Kosovo"],
]);
const territoryAreaKm2 = {
  ABK: 8665,
  ABY: 10546,
  CRM: 27000,
  GOL: 1800,
  JAK: 222236,
  NCY: 3355,
  OSS: 3900,
  SJ: 61399,
  SOL: 176120,
  TRN: 4163,
  VA: 0.49,
  XK: 10887,
};

function isTrackedCountry(country) {
  return (
    country.status === "officially-assigned" &&
    (country.unMember || nonMemberObserverStateCodes.has(country.cca2) || appSpecificCountryCodes.has(country.cca2) ||
      territoryCodes.has(country.cca2) || Object.hasOwn(disputes, country.cca2))
  );
}

function resolveContinent(region, subregion, code) {
  if (code === "AQ" || region === "Antarctic") {
    return "Antarctica";
  }

  if (region === "Americas") {
    return subregion === "South America" ? "South America" : "North America";
  }

  if (["Europe", "Asia", "Africa", "Oceania"].includes(region)) {
    return region;
  }

  throw new Error(`Unsupported continent mapping for ${code}: ${region} / ${subregion}`);
}

const countryByNumericCode = new Map(
  countries
    .filter((country) => isTrackedCountry(country) && country.ccn3)
    .map((country) => [country.ccn3, country]),
);

const atlasFeatures = feature(worldAtlas, worldAtlas.objects.countries).features;
const detailedFeatures = feature(detailedWorldAtlas, detailedWorldAtlas.objects.countries).features;
const atlasFeatureIds = new Set(atlasFeatures.map((atlasFeature) => atlasFeature.id));
atlasFeatures.push(...detailedFeatures.filter(
  (atlasFeature) => atlasFeature.id && !atlasFeatureIds.has(atlasFeature.id),
));
const groupedCountries = new Map();
const countryByCode = new Map(countries.filter(isTrackedCountry).map((country) => [country.cca2, country]));

function addFeature(code, topologyFeature) {
  const existing = groupedCountries.get(code);
  if (existing) {
    existing.features.push(topologyFeature);
    return;
  }
  const country = countryByCode.get(code);
  const dispute = disputes[code];
  const rawArea = typeof country?.area === "number" && country.area > 0 ? country.area : territoryAreaKm2[code];
  groupedCountries.set(code, {
    code,
    code3: country?.cca3 ?? code,
    name: dispute?.name ?? country.name.common,
    continent: dispute?.continent ?? resolveContinent(country.region, country.subregion, code),
    ...(typeof rawArea === "number" && rawArea > 0
      ? { area: rawArea < 10 ? Number(rawArea.toFixed(2)) : Math.round(rawArea) }
      : {}),
    features: [topologyFeature],
  });
}

for (const topologyFeature of atlasFeatures) {
  const numericCode = String(topologyFeature.id).padStart(3, "0");
  const country = countryByNumericCode.get(numericCode);
  if (country) {
    addFeature(country.cca2, topologyFeature);
  }
}
for (const [code, name] of atlasNamesByCode) {
  addFeature(code, detailedFeatures.find((candidate) => candidate.properties.name === name));
}
for (const territory of feature(territoryTopology, territoryTopology.objects.territories).features) {
  addFeature(territory.id, territory);
}
for (const code of [...territories, ...Object.keys(disputes)]) {
  if (!groupedCountries.has(code)) {
    throw new Error(`Missing geometry for ${code}`);
  }
}

const atlasBackedCountries = [...groupedCountries.values()]
  .map((groupedCountry) => {
    const mergedFeature =
      groupedCountry.features.length === 1
        ? {
            ...groupedCountry.features[0],
            properties: {
              ...groupedCountry.features[0].properties,
              code: groupedCountry.code,
              name: groupedCountry.name,
            },
          }
        : {
            type: "FeatureCollection",
            features: groupedCountry.features.map((countryFeature) => ({
              ...countryFeature,
              properties: {
                ...countryFeature.properties,
                code: groupedCountry.code,
                name: groupedCountry.name,
              },
            })),
          };

    return {
      ...groupedCountry,
      feature: mergedFeature,
    };
  })
  .sort((left, right) => left.name.localeCompare(right.name));

const atlasCodes = new Set(atlasBackedCountries.map((country) => country.code));
const markerCountries = countries
  .filter((country) => isTrackedCountry(country) && !atlasCodes.has(country.cca2))
  .map((country) => ({
    code: country.cca2,
    code3: country.cca3,
    name: country.name.common,
    continent: resolveContinent(country.region, country.subregion, country.cca2),
    latlng: country.latlng,
  }));

if (!atlasBackedCountries.some((country) => country.code === "AQ")) {
  throw new Error("Antarctica is missing from the generated dataset.");
}

if (markerCountries.length > 0) {
  throw new Error(
    `Tracked countries missing atlas geometry: ${markerCountries
      .map((country) => `${country.code} (${country.name})`)
      .join(", ")}`,
  );
}

function getPolygonCoordinates(geometry) {
  if (geometry.type === "Polygon") {
    return [geometry.coordinates];
  }

  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates;
  }

  throw new Error(`Unsupported geometry type for map feature: ${geometry.type}`);
}

function normalizeAntimeridianRing(ring) {
  if (ring.length === 0) {
    return ring;
  }

  const inputIsClosed =
    ring.length > 1 &&
    ring[0][0] === ring[ring.length - 1][0] &&
    ring[0][1] === ring[ring.length - 1][1];
  let longitudeOffset = 0;
  let previousLongitude = ring[0][0];

  const normalizedRing = ring.map(([longitude, latitude], index) => {
    if (index > 0) {
      const longitudeDelta = longitude + longitudeOffset - previousLongitude;

      if (longitudeDelta > 180) {
        longitudeOffset -= 360;
      } else if (longitudeDelta < -180) {
        longitudeOffset += 360;
      }
    }

    const normalizedLongitude = longitude + longitudeOffset;
    previousLongitude = normalizedLongitude;
    return [normalizedLongitude, latitude];
  });

  const firstPosition = normalizedRing[0];
  const lastPosition = normalizedRing[normalizedRing.length - 1];

  if (
    !inputIsClosed ||
    (firstPosition[0] === lastPosition[0] && firstPosition[1] === lastPosition[1])
  ) {
    return normalizedRing;
  }

  const longitudeSpan = Math.abs(lastPosition[0] - firstPosition[0]);

  if (longitudeSpan !== 360) {
    throw new Error(`Unable to close antimeridian ring with longitude span ${longitudeSpan}.`);
  }

  const poleLatitude = normalizedRing.every(([, latitude]) => latitude <= 0) ? -90 : 90;
  const longitudeDirection = firstPosition[0] < lastPosition[0] ? -1 : 1;
  const polarClosure = [[lastPosition[0], poleLatitude]];

  for (
    let longitude = lastPosition[0] + longitudeDirection * 90;
    longitudeDirection < 0 ? longitude > firstPosition[0] : longitude < firstPosition[0];
    longitude += longitudeDirection * 90
  ) {
    polarClosure.push([longitude, poleLatitude]);
  }

  polarClosure.push([firstPosition[0], poleLatitude], firstPosition);
  return [...normalizedRing, ...polarClosure];
}

function normalizeAntimeridianPolygons(polygons) {
  return polygons.map((polygon) => polygon.map((ring) => normalizeAntimeridianRing(ring)));
}

function buildCountryGeometry(featureInput) {
  const features = featureInput.type === "FeatureCollection" ? featureInput.features : [featureInput];
  const polygons = normalizeAntimeridianPolygons(
    features.flatMap((countryFeature) => getPolygonCoordinates(countryFeature.geometry)),
  );

  return polygons.length === 1
    ? {
        type: "Polygon",
        coordinates: polygons[0],
      }
    : {
        type: "MultiPolygon",
        coordinates: polygons,
      };
}

const allGeneratedCountries = atlasBackedCountries.map(({ code, code3, name, continent, area }) => ({
  code,
  code3,
  name,
  continent,
  ...(typeof area === "number" ? { area } : {}),
  ...((territoryCodes.has(code) || (Object.hasOwn(disputes, code) && !nonMemberObserverStateCodes.has(code))) && {
    territory: true,
  }),
}));

const geoJsonFeatureByCode = new Map([
  ...atlasBackedCountries.map((country) => [
    country.code,
    {
      type: "Feature",
      properties: {
        code: country.code,
        code3: country.code3,
        name: country.name,
        continent: country.continent,
        ...((territoryCodes.has(country.code) || Object.hasOwn(disputes, country.code)) && { territory: true }),
      },
      geometry: buildCountryGeometry(country.feature),
    },
  ]),
]);

const worldMapGeoJson = {
  type: "FeatureCollection",
  features: allGeneratedCountries.map((country) => {
    const geoJsonFeature = geoJsonFeatureByCode.get(country.code);

    if (!geoJsonFeature) {
      throw new Error(`Missing GeoJSON feature for ${country.code}`);
    }

    return geoJsonFeature;
  }),
};

const countriesByCode = new Map();

for (const country of allGeneratedCountries) {
  const existingNames = countriesByCode.get(country.code) ?? [];
  existingNames.push(country.name);
  countriesByCode.set(country.code, existingNames);
}

const duplicateCountryMessages = [...countriesByCode.entries()]
  .filter(([, names]) => names.length > 1)
  .map(([code, names]) => `${code}: ${names.join(", ")}`);

if (duplicateCountryMessages.length > 0) {
  throw new Error(
    `Duplicate country codes found while generating world data:\n${duplicateCountryMessages.join("\n")}`,
  );
}

const worldMapContents = `import type { FeatureCollection, Geometry } from "geojson";
import type { CountryRecord } from "./countries";

export const WORLD_MAP_GEOJSON = ${JSON.stringify(worldMapGeoJson)} as FeatureCollection<Geometry, CountryRecord>;
`;

const countriesContents = `import type { ContinentKey } from "./continents";

export interface CountryRecord {
  code: string;
  code3: string;
  name: string;
  continent: ContinentKey;
  area?: number;
  territory?: boolean;
}

export const countries: CountryRecord[] = ${JSON.stringify(allGeneratedCountries, null, 2)};

export const countriesByCode: Record<string, CountryRecord> = Object.fromEntries(
  countries.map((country) => [country.code, country]),
);
`;

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, "worldMap.ts"), worldMapContents);
fs.writeFileSync(path.join(outputDir, "countries.ts"), countriesContents);

console.log(
  `Generated ${allGeneratedCountries.length} countries into data/countries.ts and data/worldMap.ts`,
);
