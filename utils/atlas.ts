import { countries, countriesByCode } from "../data/countries";
import { WORLD_COUNTRY_LABEL_POINTS } from "../data/worldMapMeta";
import type { CountryStatusMap } from "../theme/types";
import { isVisitedStatus } from "./countryHelpers";
import { isVisitDate, type VisitDates } from "./visitDates";
import { collections } from "./passport";

export type Entry = {
  id: string;
  kind: "plan" | "journal" | "list";
  title: string;
  codes: string[];
  start: string;
  end: string;
  note: string;
  photos: string[];
  tasks: { title: string; done: boolean }[];
};
export const palettes = {
  Atlas: {},
  Lagoon: {
    mapVisited: "#009FAD",
    mapWishlisted: "#F37858",
    mapLived: "#886BE9",
    mapTransited: "#AD8248",
    mapHome: "#3766BC",
  },
  Orchard: {
    mapVisited: "#628F38",
    mapWishlisted: "#ECA42A",
    mapLived: "#9956AD",
    mapTransited: "#D16452",
    mapHome: "#287ABC",
  },
};
export type Atlas = {
  entries: Entry[];
  palette: keyof typeof palettes;
  legend: boolean;
  labels: boolean;
  haptics: boolean;
  home: boolean;
  wishlist: boolean;
  goal: number | null;
};
export const initialAtlas: Atlas = {
  entries: [],
  palette: "Atlas",
  legend: true,
  labels: true,
  haptics: true,
  home: true,
  wishlist: true,
  goal: null,
};
export const archiveLimit = 48 * 1024 * 1024;
export const photoLimit = 900000;

export function localDay(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}
export function daysUntil(date: string, today = localDay()) {
  return Math.round((Date.parse(date) - Date.parse(today)) / 86400000);
}
export function entryError(e: Entry, checkFuture = true) {
  if (!e.title.trim() || e.title.length > 90) return "Give this a title of up to 90 characters.";
  if (
    !e.codes.length ||
    e.codes.some((c) => !Object.hasOwn(countriesByCode, c)) ||
    new Set(e.codes).size !== e.codes.length
  )
    return "Choose at least one destination.";
  if (e.kind !== "list") {
    if (!isVisitDate(e.start) || e.start.length !== 10) return "Enter a valid start date in YYYY-MM-DD format.";
    if (e.end && (!isVisitDate(e.end) || e.end.length !== 10 || e.end < e.start))
      return "The end date must be on or after the start.";
    if (checkFuture && e.kind === "journal" && e.start > localDay()) return "Save a future trip as a plan.";
  }
  if (
    e.note.length > 6000 ||
    e.tasks.some((t) => !t.title.trim() || t.title.length > 150 || typeof t.done !== "boolean")
  )
    return "Check the notes and checklist.";
  if (e.photos.some((p) => p.length > photoLimit || !/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(p)))
    return "Choose a smaller JPEG photo.";
  return "";
}

export function parseAtlas(raw: unknown): Atlas {
  const a = raw as Atlas;
  if (
    !a ||
    !Array.isArray(a.entries) ||
    typeof a.palette !== "string" ||
    !Object.hasOwn(palettes, a.palette) ||
    [a.legend, a.labels, a.haptics, a.home, a.wishlist].some((v) => typeof v !== "boolean") ||
    !(a.goal === null || (Number.isInteger(a.goal) && a.goal > 0 && a.goal <= countries.length))
  )
    throw Error("Invalid preferences");
  const ids = new Set<string>();
  for (const e of a.entries) {
    if (
      !e ||
      typeof e.id !== "string" ||
      !/^[a-zA-Z0-9-]{1,80}$/.test(e.id) ||
      ids.has(e.id) ||
      !["list", "plan", "journal"].includes(e.kind) ||
      ![e.title, e.note, e.start, e.end].every((v) => typeof v === "string") ||
      !Array.isArray(e.codes) ||
      !e.codes.every((v) => typeof v === "string") ||
      !Array.isArray(e.tasks) ||
      !Array.isArray(e.photos) ||
      !e.photos.every((v) => typeof v === "string") ||
      entryError(e, false)
    )
      throw Error("Invalid trip or list");
    ids.add(e.id);
  }
  return a;
}

export function mergeAtlas(current: Atlas, incoming: Atlas) {
  const ids = new Set(incoming.entries.map((e) => e.id));
  return { ...incoming, entries: [...incoming.entries, ...current.entries.filter((e) => !ids.has(e.id))] };
}

const points = new Map(WORLD_COUNTRY_LABEL_POINTS.map((p) => [p.code, p.lngLat]));
export function distanceKm(a: string, b: string) {
  const start = points.get(a),
    end = points.get(b);
  if (!start || !end) return 0;
  const r = Math.PI / 180;
  const h =
    Math.sin(((end[1] - start[1]) * r) / 2) ** 2 +
    Math.cos(start[1] * r) * Math.cos(end[1] * r) * Math.sin(((end[0] - start[0]) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function personalInsights(statuses: CountryStatusMap, dates: VisitDates, year?: number) {
  const places = countries.filter((c) => isVisitedStatus(statuses[c.code]));
  const visits = places.flatMap((c) => (dates[c.code] ?? []).map((date) => ({ date, code: c.code })));
  const years = [...new Set(visits.map((v) => Number(v.date.slice(0, 4))))].sort((a, b) => a - b);
  let streak = 0,
    run = 0;
  years.forEach((y, i) => {
    run = years[i - 1] === y - 1 ? run + 1 : 1;
    streak = Math.max(streak, run);
  });
  const selected = visits.filter((v) => !year || Number(v.date.slice(0, 4)) === year);
  const dated = selected.filter((v) => v.date.length === 10).sort((a, b) => a.date.localeCompare(b.date));
  const counts = new Map<string, number>();
  dated.forEach((v) => counts.set(v.date, (counts.get(v.date) ?? 0) + 1));
  let km = 0,
    legs = 0;
  for (let i = 1; i < dated.length; i++) {
    const a = dated[i - 1],
      b = dated[i];
    if (counts.get(a.date) !== 1 || counts.get(b.date) !== 1 || a.code === b.code) continue;
    km += distanceKm(a.code, b.code);
    legs++;
  }
  const codes = new Set(selected.map((v) => v.code));
  const tracked = places.filter((c) => !year || codes.has(c.code));
  const north = tracked
    .filter((c) => points.has(c.code))
    .sort((a, b) => points.get(b.code)![1] - points.get(a.code)![1])[0];
  return {
    km: Math.round(km),
    legs,
    streak,
    north,
    years,
    places: tracked,
    visits: selected.length,
    first: tracked.filter((c) => dates[c.code]?.[0]?.startsWith(String(year))).length,
    continents: new Set(tracked.map((c) => c.continent)).size,
  };
}

export function ideasFor(statuses: CountryStatusMap, entries: Entry[]) {
  const groups = [...collections, ...entries.filter((e) => e.kind === "list")];
  const known = countries.filter((c) => isVisitedStatus(statuses[c.code]) || statuses[c.code] === "wishlisted");
  const planned = new Set(entries.filter((e) => e.kind === "plan").flatMap((e) => e.codes));
  return countries
    .filter((c) => !statuses[c.code] && !planned.has(c.code) && !c.territory)
    .map((country) => {
      const groupsHere = groups.filter((g) => g.codes.includes(country.code));
      const matches = known
        .map((c) => {
          const group = groupsHere.find((g) => g.codes.includes(c.code));
          const distance = distanceKm(c.code, country.code);
          return {
            c,
            group,
            score: (group ? 5 : 0) + (statuses[c.code] === "wishlisted" ? 2 : 0) + 3000 / (distance + 500),
          };
        })
        .sort((a, b) => b.score - a.score);
      const match = matches[0];
      const reason = match
        ? match.group
          ? `With ${match.c.name} in ${match.group.title}`
          : `Inspired by ${match.c.name} · ${statuses[match.c.code] === "wishlisted" ? "on your wishlist" : "visited"}`
        : (groupsHere[0]?.title ?? country.continent);
      return { country, reason, score: match?.score ?? groupsHere.length };
    })
    .sort((a, b) => b.score - a.score);
}
