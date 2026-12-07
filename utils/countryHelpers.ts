import { countriesByCode } from "../data/countries";
import type { AppTheme, CountryStatus, StoredCountryStatus } from "../theme/types";

export function isStoredCountryStatus(value: unknown): value is StoredCountryStatus {
  return value === "visited" || value === "wishlisted" || value === "lived" || value === "transited";
}

export function isVisitedStatus(status: CountryStatus | undefined): boolean {
  return status === "visited" || status === "lived";
}

export function getCountryByCode(code: string | null | undefined) {
  if (!code || !Object.hasOwn(countriesByCode, code)) {
    return null;
  }

  return countriesByCode[code] ?? null;
}

export function getCountryFlag(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) {
    return "";
  }
  const base = 0x1f1e6 - 65;
  return String.fromCodePoint(base + code.charCodeAt(0), base + code.charCodeAt(1));
}

export function getCountryStatusLabel(status: CountryStatus): string {
  switch (status) {
    case "lived":
      return "Lived";
    case "visited":
      return "Visited";
    case "transited":
      return "Transited";
    case "wishlisted":
      return "Wishlisted";
    default:
      return "Unmarked";
  }
}

export function getCountryStatusColor(theme: AppTheme, status: CountryStatus): string {
  switch (status) {
    case "lived":
      return theme.colors.mapLived;
    case "visited":
      return theme.colors.mapVisited;
    case "transited":
      return theme.colors.mapTransited;
    case "wishlisted":
      return theme.colors.mapWishlisted;
    default:
      return theme.colors.mapUnmarked;
  }
}
