import { createBrowserSupabase } from "@/lib/supabase/client";
import { dateKey, type CalendarSlot } from "@/lib/plan/calendar";
import { PLAN_MEALS, type PlanMeal, type PlanSlot } from "@/lib/plan/fill";

export type PlanTemplate = { id: string; name: string; slots: PlanSlot[] };

async function client() {
  const supabase = createBrowserSupabase();
  if (!supabase) throw new Error("The week is not connected yet. Start the local database, then try again.");
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new Error("Log in again to save your week.");
  return { supabase, userId: data.user.id };
}

export async function saveTemplate(name: string, slots: PlanSlot[]) {
  const { supabase, userId } = await client();
  const { data, error } = await supabase
    .from("plan_templates")
    .insert({ user_id: userId, name: name.trim().slice(0, 80), slots })
    .select("id, name, slots")
    .single();
  if (error) throw new Error(error.message);
  return { id: data.id as string, name: data.name as string, slots: data.slots as PlanSlot[] };
}

export async function deleteTemplate(id: string) {
  const { supabase } = await client();
  const { error } = await supabase.from("plan_templates").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function loadCalendarSlots(from: string, to: string): Promise<CalendarSlot[]> {
  const { supabase } = await client();
  const { data, error } = await supabase
    .from("meal_calendar_slots")
    .select("plan_date, meal, recipe_slug")
    .gte("plan_date", from)
    .lte("plan_date", to);
  if (error) throw new Error(error.message);
  const map = new Map<string, string>();
  for (const row of data ?? []) {
    const date = String(row.plan_date).slice(0, 10);
    map.set(`${date}|${row.meal}`, row.recipe_slug as string);
  }
  const slots: CalendarSlot[] = [];
  const start = new Date(`${from}T12:00:00`);
  const end = new Date(`${to}T12:00:00`);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const date = dateKey(d);
    for (const meal of PLAN_MEALS) {
      slots.push({ date, meal, recipeSlug: map.get(`${date}|${meal}`) ?? null });
    }
  }
  return slots;
}

export async function saveCalendarMeal(date: string, meal: PlanMeal, recipeSlug: string | null) {
  const { supabase, userId } = await client();
  const cleared = await supabase.from("meal_calendar_slots").delete().eq("user_id", userId).eq("plan_date", date).eq("meal", meal);
  if (cleared.error) throw new Error(cleared.error.message);
  if (!recipeSlug) return;
  const inserted = await supabase
    .from("meal_calendar_slots")
    .insert({ user_id: userId, plan_date: date, meal, recipe_slug: recipeSlug });
  if (inserted.error) throw new Error(inserted.error.message);
}
