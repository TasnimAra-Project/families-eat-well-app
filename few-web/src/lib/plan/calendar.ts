import type { PlanMeal } from "@/lib/plan/fill";

export type CalendarSlot = { date: string; meal: PlanMeal; recipeSlug: string | null };

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map((part) => Number(part));
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function formatDayLabel(key: string): string {
  const d = parseDateKey(key);
  return d.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
}

export function monthLabel(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export type MonthCell = { date: Date; inMonth: boolean; key: string };

export function monthGrid(year: number, month: number): MonthCell[] {
  const first = new Date(year, month, 1);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  const cells: MonthCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    cells.push({ date, inMonth: date.getMonth() === month, key: dateKey(date) });
  }
  const trimmed = cells;
  while (trimmed.length > 35 && trimmed.slice(-7).every((cell) => !cell.inMonth)) trimmed.pop();
  return trimmed;
}

export function gridDateSpan(cells: MonthCell[]): { from: string; to: string } {
  if (cells.length === 0) {
    const today = dateKey(new Date());
    return { from: today, to: today };
  }
  return { from: cells[0].key, to: cells[cells.length - 1].key };
}

export function weekStartKey(anchor: string): string {
  const d = parseDateKey(anchor);
  const sun = new Date(d);
  sun.setDate(d.getDate() - d.getDay());
  return dateKey(sun);
}

export function shiftWeekStart(weekStart: string, weeks: number): string {
  const d = parseDateKey(weekStart);
  d.setDate(d.getDate() + weeks * 7);
  return dateKey(d);
}

export function formatWeekRange(weekStart: string): string {
  const dates = scopeDates(weekStart, "week");
  const start = parseDateKey(dates[0]);
  const end = parseDateKey(dates[6]);
  const sameMonth = start.getMonth() === end.getMonth();
  const startPart = start.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const endPart = end.toLocaleDateString(undefined, sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" });
  return `${startPart} – ${endPart}`;
}

export function scopeDates(anchor: string, scope: "day" | "week" | "month"): string[] {
  const d = parseDateKey(anchor);
  if (scope === "day") return [anchor];
  if (scope === "week") {
    const sun = new Date(d);
    sun.setDate(d.getDate() - d.getDay());
    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(sun);
      day.setDate(sun.getDate() + i);
      return dateKey(day);
    });
  }
  const year = d.getFullYear();
  const month = d.getMonth();
  const last = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: last }, (_, i) => dateKey(new Date(year, month, i + 1)));
}

const MEAL_LABEL: Record<PlanMeal, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

export function mealShortLabel(meal: PlanMeal): string {
  return MEAL_LABEL[meal];
}