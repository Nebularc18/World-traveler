import { CONTINENT_ORDER } from "../data/continents";
import type { CountryRecord } from "../data/countries";
import { getCountryDivisionLabel, getRegionsForCountry, TOTAL_REGIONS_COUNT } from "../data/regions";
import type { CountryStatusMap, RegionStatusMap } from "../theme/types";
import { isVisitedStatus } from "./countryHelpers";
import { projectTerritoryCounts } from "./territoryCounting";
import { countRegionsByCountry } from "./regionStatusChange";

// Disputed sub-territories whose geographic area is already included in their sovereign parent's area.
const OVERLAPPING_AREA_PARENTS: Readonly<Record<string, string>> = {
  ABK: "GE",
  ABY: "SD",
  CRM: "UA",
  GOL: "SY",
  JAK: "IN",
  NCY: "CY",
  OSS: "GE",
  SOL: "SO",
  TRN: "MD",
};

export interface ContinentBreakdown {
  continent: (typeof CONTINENT_ORDER)[number];
  totalCountries: number;
  visitedCount: number;
  wishlistedCount: number;
  visitedPercentage: number;
}

export interface CountryRegionProgress {
  code: string;
  name: string;
  divisionPlural: string;
  visitedCount: number;
  wishlistedCount: number;
  totalRegions: number;
  visitedPercentage: number;
}

export interface TravelStats {
  totalCountries: number;
  visitedCount: number;
  visitedPercentage: number;
  livedCount: number;
  transitedCount: number;
  wishlistedCount: number;
  wishlistedPercentage: number;
  totalAreaKm2: number;
  visitedAreaKm2: number;
  visitedAreaPercentage: number;
  totalContinents: number;
  visitedContinentCount: number;
  visitedContinentPercentage: number;
  wishlistedContinentCount: number;
  wishlistedContinentPercentage: number;
  totalRegions: number;
  visitedRegionCount: number;
  wishlistedRegionCount: number;
  countriesWithVisitedRegions: CountryRegionProgress[];
  breakdown: ContinentBreakdown[];
}

export function calculateTravelStats(
  countries: CountryRecord[],
  statuses: CountryStatusMap,
  regionStatuses: RegionStatusMap = {},
  territoryParents: Readonly<Record<string, string>> = {},
): TravelStats {
  const breakdown: ContinentBreakdown[] = CONTINENT_ORDER.map((continent) => ({
    continent,
    totalCountries: 0,
    visitedCount: 0,
    wishlistedCount: 0,
    visitedPercentage: 0,
  }));

  const continentIndex = Object.fromEntries(
    breakdown.map((item, index) => [item.continent, index]),
  ) as Record<(typeof CONTINENT_ORDER)[number], number>;

  let visitedCount = 0;
  let livedCount = 0;
  let transitedCount = 0;
  let wishlistedCount = 0;
  let totalAreaKm2 = 0;
  let visitedAreaKm2 = 0;
  let visitedRegionCount = 0;
  let wishlistedRegionCount = 0;
  const countriesWithVisitedRegions: CountryRegionProgress[] = [];

  const counted = projectTerritoryCounts(countries, statuses, territoryParents);
  for (const country of counted.countries) {
    const continentStats = breakdown[continentIndex[country.continent]];
    continentStats.totalCountries += 1;

    const status = counted.statuses[country.code];

    if (isVisitedStatus(status)) {
      visitedCount += 1;
      continentStats.visitedCount += 1;
    }

    if (status === "lived") {
      livedCount += 1;
    }

    if (status === "transited") {
      transitedCount += 1;
    }

    if (status === "wishlisted") {
      wishlistedCount += 1;
      continentStats.wishlistedCount += 1;
    }
  }

  const regionCountsByCountry = countRegionsByCountry(regionStatuses);

  for (const country of countries) {
    const area = country.area ?? 0;
    const overlappingParent = OVERLAPPING_AREA_PARENTS[country.code];
    if (!overlappingParent) {
      totalAreaKm2 += area;
      if (isVisitedStatus(statuses[country.code])) {
        visitedAreaKm2 += area;
      }
    } else if (isVisitedStatus(statuses[country.code]) && !isVisitedStatus(statuses[overlappingParent])) {
      visitedAreaKm2 += area;
    }

    const counts = regionCountsByCountry.get(country.code);
    if (counts) {
      visitedRegionCount += counts.visited;
      wishlistedRegionCount += counts.wishlisted;
      if (counts.visited > 0) {
        const total = getRegionsForCountry(country.code).length;
        countriesWithVisitedRegions.push({
          code: country.code,
          name: country.name,
          divisionPlural: getCountryDivisionLabel(country.code).plural.toLowerCase(),
          visitedCount: counts.visited,
          wishlistedCount: counts.wishlisted,
          totalRegions: total,
          visitedPercentage: percentage(counts.visited, total),
        });
      }
    }
  }

  for (const item of breakdown) {
    item.visitedPercentage = percentage(item.visitedCount, item.totalCountries);
  }

  countriesWithVisitedRegions.sort(
    (left, right) =>
      right.visitedPercentage - left.visitedPercentage ||
      right.visitedCount - left.visitedCount ||
      left.name.localeCompare(right.name),
  );

  const totalCountries = counted.countries.length;
  const totalContinents = breakdown.length;
  const visitedContinentCount = breakdown.filter((item) => item.visitedCount > 0).length;
  const wishlistedContinentCount = breakdown.filter((item) => item.wishlistedCount > 0).length;

  return {
    totalCountries,
    visitedCount,
    visitedPercentage: percentage(visitedCount, totalCountries),
    livedCount,
    transitedCount,
    wishlistedCount,
    wishlistedPercentage: percentage(wishlistedCount, totalCountries),
    totalAreaKm2,
    visitedAreaKm2,
    visitedAreaPercentage: percentage(visitedAreaKm2, totalAreaKm2),
    totalContinents,
    visitedContinentCount,
    visitedContinentPercentage: percentage(visitedContinentCount, totalContinents),
    wishlistedContinentCount,
    wishlistedContinentPercentage: percentage(wishlistedContinentCount, totalContinents),
    totalRegions: TOTAL_REGIONS_COUNT,
    visitedRegionCount,
    wishlistedRegionCount,
    countriesWithVisitedRegions,
    breakdown,
  };
}

export function percentage(value: number, total: number): number {
  if (total === 0) {
    return 0;
  }

  return Number(((value / total) * 100).toFixed(1));
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(1).replace(/\.0$/, "")}%`;
}

export function formatAreaKm2(areaKm2: number): string {
  if (areaKm2 >= 1_000_000) {
    return `${(areaKm2 / 1_000_000).toFixed(1).replace(/\.0$/, "")}M km²`;
  }
  if (areaKm2 >= 10_000) {
    return `${Math.round(areaKm2 / 1_000)}k km²`;
  }
  return `${Math.round(areaKm2).toLocaleString()} km²`;
}
