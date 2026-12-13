import type { DataDrivenPropertyValueSpecification } from "@maplibre/maplibre-gl-style-spec";
import type { StoredCountryStatus } from "../theme/types";

export function buildStatusFillColor(
  statuses: Partial<Record<string, StoredCountryStatus>>,
  colors: {
    unmarked: string;
    visited: string;
    wishlisted: string;
    lived?: string;
    transited?: string;
    home?: string;
  },
  homeCountry?: string | null,
): DataDrivenPropertyValueSpecification<string> {
  const livedCodes: string[] = [];
  const visitedCodes: string[] = [];
  const transitedCodes: string[] = [];
  const wishlistedCodes: string[] = [];

  for (const [code, status] of Object.entries(statuses)) {
    if (homeCountry && code === homeCountry && colors.home) {
      continue;
    }
    if (status === "lived") {
      livedCodes.push(code);
    } else if (status === "visited") {
      visitedCodes.push(code);
    } else if (status === "transited") {
      transitedCodes.push(code);
    } else if (status === "wishlisted") {
      wishlistedCodes.push(code);
    }
  }

  const expression: unknown[] = ["match", ["get", "code"]];

  if (homeCountry && colors.home) {
    expression.push([homeCountry], colors.home);
  }
  if (livedCodes.length > 0 && colors.lived) {
    expression.push(livedCodes, colors.lived);
  }
  if (visitedCodes.length > 0) {
    expression.push(visitedCodes, colors.visited);
  }
  if (transitedCodes.length > 0 && colors.transited) {
    expression.push(transitedCodes, colors.transited);
  }
  if (wishlistedCodes.length > 0) {
    expression.push(wishlistedCodes, colors.wishlisted);
  }

  expression.push(colors.unmarked);
  return expression.length > 3
    ? (expression as DataDrivenPropertyValueSpecification<string>)
    : colors.unmarked;
}

export function visibleMapStatuses<T extends string>(statuses: Partial<Record<string,T>>, wishlist: boolean) {
  return wishlist ? statuses : Object.fromEntries(Object.entries(statuses).filter(([, value]) => value !== "wishlisted"));
}
