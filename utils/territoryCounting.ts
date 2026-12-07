import { countriesByCode, type CountryRecord } from "../data/countries";
import territoryOptions from "../data/territoryOptions.json";
import type { CountryStatusMap } from "../theme/types";

interface TerritoryOption {
  choices: string[];
  defaultParent?: string;
}

export const disputedTerritoryOptions: Record<string, TerritoryOption> = territoryOptions.disputes;
export const disputedTerritories = Object.keys(disputedTerritoryOptions)
  .map((code) => countriesByCode[code])
  .sort((left, right) => left.name.localeCompare(right.name));

export function getTerritoryParent(code: string, preferences: Readonly<Record<string, string>>): string {
  const options = disputedTerritoryOptions[code];
  if (!options) {
    return code;
  }
  const override = preferences[code];
  return override === code || options.choices.includes(override)
    ? override
    : options.defaultParent ?? options.choices[0];
}

export function projectTerritoryCounts(
  catalog: CountryRecord[],
  statuses: CountryStatusMap,
  preferences: Readonly<Record<string, string>>,
) {
  const includedCodes = new Set(catalog.map(({ code }) => code));
  const nextStatuses = { ...statuses };
  const contributors: Partial<Record<string, string[]>> = {};
  const countedCountries = catalog.filter(({ code }) => {
    const parent = getTerritoryParent(code, preferences);
    if (parent === code || !includedCodes.has(parent)) {
      return true;
    }
    const status = statuses[code];
    if (status === "visited" || status === "wishlisted") {
      (contributors[parent] ??= []).push(code);
    }
    if (status === "visited" || (status === "wishlisted" && nextStatuses[parent] !== "visited")) {
      nextStatuses[parent] = status;
    }
    delete nextStatuses[code];
    return false;
  });
  return { countries: countedCountries, statuses: nextStatuses, contributors };
}
