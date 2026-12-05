import type { Recipe } from "@/data/types";
import type { CalendarSlot } from "@/lib/plan/calendar";
import type { PlanMeal } from "@/lib/plan/fill";

function dateOnly(value: string) {
  return value.slice(0, 10);
}

function daysBetween(a: string, b: string) {
  const start = new Date(`${dateOnly(a)}T12:00:00`);
  const end = new Date(`${dateOnly(b)}T12:00:00`);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

function lastUsedDays(slug: string, beforeDate: string, slots: CalendarSlot[]): number {
  let best = 999;
  for (const slot of slots) {
    if (slot.recipeSlug !== slug) continue;
    if (slot.date >= beforeDate) continue;
    const gap = daysBetween(slot.date, beforeDate);
    if (gap >= 0 && gap < best) best = gap;
  }
  return best;
}

export function savedRecipePool(recipes: Recipe[], savedLibrarySlugs: string[]): Recipe[] {
  const saved = new Set(savedLibrarySlugs);
  return recipes.filter((recipe) => saved.has(recipe.slug) || recipe.slug.startsWith("mine-"));
}

export function suggestRecipeForMeal(
  meal: PlanMeal,
  date: string,
  slots: CalendarSlot[],
  recipes: Recipe[],
  savedLibrarySlugs: string[],
  skipSlugs: Set<string>,
): Recipe | null {
  const usedToday = new Set(
    slots.filter((slot) => slot.date === date && slot.recipeSlug).map((slot) => slot.recipeSlug as string),
  );

  const candidates = savedRecipePool(recipes, savedLibrarySlugs).filter(
    (recipe) =>
      recipe.meals.includes(meal) &&
      !usedToday.has(recipe.slug) &&
      !skipSlugs.has(recipe.slug) &&
      !slots.some((slot) => slot.date === date && slot.meal === meal && slot.recipeSlug === recipe.slug),
  );

  if (candidates.length === 0) return null;

  const scored = candidates.map((recipe) => ({
    recipe,
    score: lastUsedDays(recipe.slug, date, slots),
  }));
  scored.sort((a, b) => b.score - a.score || a.recipe.title.localeCompare(b.recipe.title));
  return scored[0]?.recipe ?? null;
}

export function suggestForDay(
  date: string,
  slots: CalendarSlot[],
  recipes: Recipe[],
  savedLibrarySlugs: string[],
  skipByMeal: Record<PlanMeal, Set<string>>,
): { meal: PlanMeal; recipe: Recipe }[] {
  const meals: PlanMeal[] = ["breakfast", "lunch", "dinner", "snack"];
  const out: { meal: PlanMeal; recipe: Recipe }[] = [];
  for (const meal of meals) {
    const hasMeal = slots.some((slot) => slot.date === date && slot.meal === meal && slot.recipeSlug);
    if (hasMeal) continue;
    const recipe = suggestRecipeForMeal(meal, date, slots, recipes, savedLibrarySlugs, skipByMeal[meal] ?? new Set());
    if (recipe) out.push({ meal, recipe });
  }
  return out;
}