import { countries } from "../data/countries";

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

const searchNames = new Map(
  countries.map(({ code, name }) => [code, [name, ...(aliases[code] ?? [])].map(normalizeCountrySearch)]),
);

export function rankCountrySearch(
  { code, code3 }: { code: string; code3: string },
  search: string,
) {
  const names = searchNames.get(code) ?? [];
  if (!search || code.toLowerCase() === search || code3.toLowerCase() === search || names.includes(search)) {
    return 0;
  }
  return names.some((name) => name.includes(search)) ? 1 : -1;
}
