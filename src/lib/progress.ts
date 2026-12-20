import { addDays, today, weekStart } from "./dates";
import type { ReviewLog, SessionLog } from "./types";

/** Dias seguidos com sessão registrada, terminando hoje (ou ontem, se hoje ainda não teve sessão). */
export function streak(sessions: SessionLog[], now = today()): number {
  const days = new Set(sessions.map((s) => s.date));
  let cursor = days.has(now) ? now : addDays(now, -1);
  let count = 0;
  while (days.has(cursor)) {
    count++;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export interface WeekPoint {
  week: string; // segunda-feira da semana
  value: number;
}

/** Soma por semana das últimas n semanas (a mais antiga primeiro). */
export function weekly<T extends { date: string }>(items: T[], value: (item: T) => number, n = 8, now = today()): WeekPoint[] {
  const current = weekStart(now);
  const weeks = Array.from({ length: n }, (_, i) => addDays(current, -7 * (n - 1 - i)));
  const totals = new Map(weeks.map((w) => [w, 0]));
  for (const item of items) {
    const w = weekStart(item.date);
    if (totals.has(w)) totals.set(w, totals.get(w)! + value(item));
  }
  return weeks.map((w) => ({ week: w, value: totals.get(w)! }));
}

export const minutesPerWeek = (sessions: SessionLog[], now = today()) => weekly(sessions, (s) => s.minutes, 8, now);
export const reviewsPerWeek = (reviews: ReviewLog[], now = today()) => weekly(reviews, () => 1, 8, now);
