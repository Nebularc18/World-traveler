export type VisitDates = Partial<Record<string, string[]>>;

export function isVisitDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^[1-9]\d{3}(?:-\d{2}-\d{2})?$/.test(value)) {
    return false;
  }
  if (value.length === 4) {
    return true;
  }
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function parseVisitDates(value: unknown): VisitDates {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value)
      .filter(([code, dates]) => /^[A-Z0-9]{2,5}$/.test(code) && Array.isArray(dates))
      .map(([code, dates]) => [code, [...new Set((dates as unknown[]).filter(isVisitDate))].sort()])
      .filter(([, dates]) => dates.length > 0),
  );
}

export function mergeVisitDates(current: VisitDates, incoming: VisitDates): VisitDates {
  let next = current;
  for (const [code, dates] of Object.entries(incoming)) {
    const existing = current[code] ?? [];
    const merged = [...new Set([...existing, ...(dates ?? [])])].sort();
    if (merged.length !== existing.length) {
      next = { ...next, [code]: merged };
    }
  }
  return next;
}
