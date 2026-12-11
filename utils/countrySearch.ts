import { countries } from "../data/countries";
import { getRegionsForCountry } from "../data/regions";

const aliases: Record<string, string[]> = {
  CD: ["DR Congo", "Democratic Republic of the Congo", "Congo Kinshasa"],
  CG: ["Republic of the Congo", "Congo Brazzaville"],
  CI: ["Côte d’Ivoire"],
  CV: ["Cape Verde"],
  CZ: ["Czech Republic"],
  GB: ["UK", "Great Britain", "Britain"],
  KP: ["DPRK"],
  KR: ["Republic of Korea", "ROK"],
  MM: ["Burma"],
  MK: ["Macedonia"],
  NL: ["Holland"],
  SZ: ["Swaziland"],
  TL: ["East Timor"],
  TR: ["Turkey"],
  AE: ["UAE"],
  US: ["United States of America", "U.S.", "U.S.A.", "America"],
  VA: ["Holy See"],
  VN: ["Viet Nam"],
};

export function normalizeCountrySearch(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f.'’]/g, "")
    .replace(/[-\s]+/g, " ")
    .trim();
}

let cachedSearchNames: Map<string, string[]> | null = null;
let cachedRegionSearchEntriesByCountry: Map<string, { name: string; normalized: string }[]> | null = null;

function getSearchNames(): Map<string, string[]> {
  if (!cachedSearchNames) {
    cachedSearchNames = new Map(
      countries.map(({ code, name }) => [code, [name, ...(aliases[code] ?? [])].map(normalizeCountrySearch)]),
    );
  }
  return cachedSearchNames;
}

function getRegionSearchEntriesByCountry(): Map<string, { name: string; normalized: string }[]> {
  if (!cachedRegionSearchEntriesByCountry) {
    cachedRegionSearchEntriesByCountry = new Map(
      countries.map(({ code }) => [
        code,
        getRegionsForCountry(code).map((region) => ({
          name: region.name,
          normalized: normalizeCountrySearch(region.name),
        })),
      ]),
    );
  }
  return cachedRegionSearchEntriesByCountry;
}

export function findMatchingRegionName(countryCode: string, search: string): string | null {
  if (!search || search.length < 2) {
    return null;
  }
  const entries = getRegionSearchEntriesByCountry().get(countryCode);
  if (!entries) {
    return null;
  }
  const exact = entries.find((entry) => entry.normalized === search);
  if (exact) {
    return exact.name;
  }
  const partial = entries.find((entry) => entry.normalized.includes(search));
  return partial?.name ?? null;
}

export function rankCountrySearch(
  { code, code3 }: { code: string; code3: string },
  search: string,
) {
  if (!search) {
    return 0;
  }
  const names = getSearchNames().get(code) ?? [];
  if (code.toLowerCase() === search || code3.toLowerCase() === search || names.includes(search)) {
    return 0;
  }
  if (names.some((name) => name.includes(search))) {
    return 1;
  }
  if (findMatchingRegionName(code, search)) {
    return 2;
  }
  return -1;
}
