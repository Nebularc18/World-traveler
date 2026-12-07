import type { CountryRecord } from "../data/countries";
import type { CountryStatusMap } from "../theme/types";
import { isVisitedStatus } from "./countryHelpers";
import type { VisitDates } from "./visitDates";

export interface YearVisitSummary {
  year: number;
  totalVisits: number;
  countries: string[];
  newCountries: string[];
}

export interface TimelineVisit {
  code: string;
  name: string;
  date: string;
  year: number;
  isFirstVisit: boolean;
}

export interface MostVisitedCountry {
  code: string;
  name: string;
  visitCount: number;
  latestDate: string;
}

export interface VisitTimelineStats {
  totalDatedVisits: number;
  years: YearVisitSummary[];
  recentVisits: TimelineVisit[];
  mostVisited: MostVisitedCountry[];
}

export function extractVisitYear(date: string): number {
  return Number.parseInt(date.slice(0, 4), 10);
}

export function getVisitYears(visitDates: VisitDates, statuses?: CountryStatusMap): number[] {
  const years = new Set<number>();
  for (const [code, dates] of Object.entries(visitDates)) {
    if (statuses && !isVisitedStatus(statuses[code])) {
      continue;
    }
    for (const date of dates ?? []) {
      const year = extractVisitYear(date);
      if (Number.isFinite(year)) {
        years.add(year);
      }
    }
  }
  return [...years].sort((a, b) => a - b);
}

export function getLatestVisitDate(visitDates: VisitDates, code: string): string | null {
  const dates = visitDates[code];
  if (!dates || dates.length === 0) {
    return null;
  }
  return dates[dates.length - 1] ?? null;
}

export function statusesAsOfYear(
  statuses: CountryStatusMap,
  visitDates: VisitDates,
  year: number,
): CountryStatusMap {
  const result: CountryStatusMap = {};
  for (const [code, dates] of Object.entries(visitDates)) {
    if (!dates || dates.length === 0) {
      continue;
    }
    const current = statuses[code];
    if (!isVisitedStatus(current)) {
      continue;
    }
    const earliestYear = extractVisitYear(dates[0]);
    if (earliestYear <= year) {
      result[code] = current === "lived" ? "lived" : "visited";
    }
  }
  return result;
}

export function calculateVisitTimeline(
  countries: CountryRecord[],
  statuses: CountryStatusMap,
  visitDates: VisitDates,
): VisitTimelineStats {
  const countryNameByCode = new Map(countries.map((country) => [country.code, country.name]));
  const firstYearByCountry = new Map<string, number>();
  const visitsByYearMap = new Map<number, { totalVisits: number; countries: Set<string>; newCountries: Set<string> }>();
  const allVisits: TimelineVisit[] = [];
  const mostVisited: MostVisitedCountry[] = [];

  for (const [code, rawDates] of Object.entries(visitDates)) {
    if (!rawDates || rawDates.length === 0 || !countryNameByCode.has(code)) {
      continue;
    }
    const status = statuses[code];
    if (status && !isVisitedStatus(status)) {
      continue;
    }
    const dates = [...rawDates].sort();
    const earliestYear = extractVisitYear(dates[0]);
    firstYearByCountry.set(code, earliestYear);
    const name = countryNameByCode.get(code)!;

    if (dates.length > 1) {
      mostVisited.push({
        code,
        name,
        visitCount: dates.length,
        latestDate: dates[dates.length - 1],
      });
    }

    dates.forEach((date, index) => {
      const year = extractVisitYear(date);
      let bucket = visitsByYearMap.get(year);
      if (!bucket) {
        bucket = { totalVisits: 0, countries: new Set(), newCountries: new Set() };
        visitsByYearMap.set(year, bucket);
      }
      bucket.totalVisits += 1;
      bucket.countries.add(code);
      if (year === earliestYear) {
        bucket.newCountries.add(code);
      }
      allVisits.push({
        code,
        name,
        date,
        year,
        isFirstVisit: index === 0,
      });
    });
  }

  const years: YearVisitSummary[] = [...visitsByYearMap.entries()]
    .sort(([left], [right]) => right - left)
    .map(([year, bucket]) => ({
      year,
      totalVisits: bucket.totalVisits,
      countries: [...bucket.countries].sort(),
      newCountries: [...bucket.newCountries].sort(),
    }));

  allVisits.sort((left, right) => right.date.localeCompare(left.date) || left.name.localeCompare(right.name));
  mostVisited.sort(
    (left, right) =>
      right.visitCount - left.visitCount ||
      right.latestDate.localeCompare(left.latestDate) ||
      left.name.localeCompare(right.name),
  );

  return {
    totalDatedVisits: allVisits.length,
    years,
    recentVisits: allVisits,
    mostVisited,
  };
}
