import { countries, type CountryRecord } from "../data/countries";
import type { CountryStatusMap } from "../theme/types";
import { isVisitedStatus } from "./countryHelpers";
import type { VisitDates } from "./visitDates";

export function passportStamps(statuses: CountryStatusMap, visits: VisitDates, year: number | null) {
  const stamps: { country: CountryRecord; dates: string[]; isReturn: boolean }[] = [];
  for (const country of countries) {
    if (!isVisitedStatus(statuses[country.code])) continue;
    const all = visits[country.code] ?? [];
    const dates = year === null ? all : all.filter((date) => date.startsWith(String(year)));
    if (year !== null && !dates.length) continue;
    stamps.push({ country, dates, isReturn: year !== null && dates[0] !== all[0] });
  }
  return stamps.sort(
    (a, b) =>
      (b.dates[b.dates.length - 1] ?? "").localeCompare(a.dates[a.dates.length - 1] ?? "") ||
      a.country.name.localeCompare(b.country.name),
  );
}

export function nextMilestone(count: number, total: number) {
  return [1, 5, 10, 25, 50, 75, 100, 150, 200].find((n) => n > count && n < total) ?? total;
}

export function parseGoal(value: string, total: number) {
  return /^\d+$/.test(value) && Number(value) > 0 && Number(value) <= total ? Number(value) : null;
}

export const collections = [
  { title: "Nordic landscapes", codes: ["IS", "NO", "DK", "SE", "FI"] },
  { title: "Pacific islands", codes: ["JP", "PH", "NZ", "FJ", "WS", "TO", "VU", "PW"] },
  { title: "Mediterranean shores", codes: ["GR", "IT", "HR", "MT", "ES", "FR", "TR", "TN", "MA", "CY"] },
  { title: "Along the Andes", codes: ["PE", "CL", "AR", "BO", "EC", "CO", "VE"] },
];

export function collectionProgress(codes: string[], statuses: CountryStatusMap) {
  const visited = codes.filter((code) => isVisitedStatus(statuses[code]));
  const saved = codes.filter((code) => statuses[code] === "wishlisted");
  const remaining = codes.filter((code) => !isVisitedStatus(statuses[code]) && statuses[code] !== "wishlisted");
  return { visited, saved, remaining, ordered: [...saved, ...remaining, ...visited] };
}
