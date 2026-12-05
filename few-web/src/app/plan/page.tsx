import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { PlanApp } from "@/components/plan/PlanApp";
import { seedData } from "@/data";
import { loadProfile } from "@/lib/profile/load";
import { gridDateSpan, monthGrid, scopeDates, weekStartKey, dateKey, type CalendarSlot } from "@/lib/plan/calendar";
import { PLAN_MEALS, type PlanSlot } from "@/lib/plan/fill";
import type { PlanTemplate } from "@/lib/plan/store";
import { recipeFromRow, type OwnNutrition } from "@/lib/recipes/own";
import { createServerSupabase } from "@/lib/supabase/server";

function parseMonth(value: string | undefined): { year: number; month: number } {
  const now = new Date();
  if (!value || !/^\d{4}-\d{2}$/.test(value)) {
    return { year: now.getFullYear(), month: now.getMonth() };
  }
  const [y, m] = value.split("-").map(Number);
  return { year: y, month: (m ?? 1) - 1 };
}

async function PlanGate({
  templateId,
  monthParam,
}: {
  templateId: string | null;
  monthParam: string | undefined;
}) {
  await connection();
  const supabase = await createServerSupabase();
  if (!supabase) redirect("/");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/");
  const profile = await loadProfile(data.user.id);
  const { year, month } = parseMonth(monthParam);
  const cells = monthGrid(year, month);
  const monthSpan = gridDateSpan(cells);
  const weekSpan = scopeDates(weekStartKey(dateKey(new Date())), "week");
  const from = monthSpan.from < weekSpan[0] ? monthSpan.from : weekSpan[0];
  const to = monthSpan.to > weekSpan[6] ? monthSpan.to : weekSpan[6];

  const [templateResult, ownResult, calendarResult] = await Promise.all([
    supabase.from("plan_templates").select("id, name, slots").eq("user_id", data.user.id).order("created_at", { ascending: false }),
    supabase.from("user_recipes").select("id, title, source_url, ingredients, steps, servings, total_min, meals, nutrition").eq("user_id", data.user.id),
    supabase
      .from("meal_calendar_slots")
      .select("plan_date, meal, recipe_slug")
      .eq("user_id", data.user.id)
      .gte("plan_date", from)
      .lte("plan_date", to),
  ]);
  const templates: PlanTemplate[] = templateResult.error
    ? []
    : (templateResult.data ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        slots: (row.slots as PlanSlot[]) ?? [],
      }));
  const requested = templateId ? templates.find((item) => item.id === templateId) : undefined;
  const own = ownResult.error ? [] : (ownResult.data ?? []).map((row) => recipeFromRow(row));
  const nutrition: Record<string, OwnNutrition> = {};
  for (const item of own) {
    if (item.nutrition) nutrition[item.recipe.slug] = item.nutrition;
  }

  const calendarSlots = calendarSlotsFromRows(calendarResult.error ? [] : (calendarResult.data ?? []), from, to);

  return (
    <main id="main" className="min-h-full px-4 py-6 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Plan</h1>
      <div className="mt-2">
        <PlanApp
          recipes={[...own.map((item) => item.recipe), ...seedData.recipes]}
          foods={seedData.foods}
          profile={profile}
          initialCalendarSlots={calendarSlots}
          initialTemplates={templates}
          initialNutrition={nutrition}
          templateToApply={requested?.id ?? null}
          initialYear={year}
          initialMonth={month}
        />
      </div>
    </main>
  );
}

function calendarSlotsFromRows(
  rows: { plan_date: unknown; meal: unknown; recipe_slug: unknown }[],
  from: string,
  to: string,
): CalendarSlot[] {
  const map = new Map<string, string>();
  for (const row of rows) {
    const date = String(row.plan_date).slice(0, 10);
    map.set(`${date}|${row.meal}`, String(row.recipe_slug));
  }
  const slots: CalendarSlot[] = [];
  const start = new Date(`${from}T12:00:00`);
  const end = new Date(`${to}T12:00:00`);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const date = `${y}-${m}-${day}`;
    for (const meal of PLAN_MEALS) {
      slots.push({ date, meal, recipeSlug: map.get(`${date}|${meal}`) ?? null });
    }
  }
  return slots;
}

export default function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ template?: string; view?: string; month?: string }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-blush" />}>
      <PlanLoader searchParams={searchParams} />
    </Suspense>
  );
}

async function PlanLoader({ searchParams }: { searchParams: Promise<{ template?: string; view?: string; month?: string }> }) {
  const params = await searchParams;
  const templateId = typeof params.template === "string" ? params.template : null;
  const monthParam = typeof params.month === "string" ? params.month : undefined;
  return <PlanGate templateId={templateId} monthParam={monthParam} />;
}