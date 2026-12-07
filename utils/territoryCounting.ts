import { countriesByCode, type CountryRecord } from "../data/countries";
import territoryOptions from "../data/territoryOptions.json";
import type { CountryStatus, CountryStatusMap } from "../theme/types";

const STATUS_PRIORITY: Record<CountryStatus, number> = {
  unmarked: 0,
  wishlisted: 1,
  transited: 2,
  visited: 3,
  lived: 4,
};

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
    if (status) {
      (contributors[parent] ??= []).push(code);
      const currentParentStatus = nextStatuses[parent] ?? "unmarked";
      if (STATUS_PRIORITY[status] > STATUS_PRIORITY[currentParentStatus]) {
        nextStatuses[parent] = status;
      }
    }
    delete nextStatuses[code];
    return false;
  });
  return { countries: countedCountries, statuses: nextStatuses, contributors };
}
