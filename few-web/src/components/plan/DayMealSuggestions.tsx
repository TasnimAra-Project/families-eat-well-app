"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { Recipe } from "@/data/types";
import { type CalendarSlot, mealShortLabel } from "@/lib/plan/calendar";
import type { PlanMeal } from "@/lib/plan/fill";
import { listSavedLibrarySlugs } from "@/lib/recipes/saved-library";
import { suggestForDay, suggestRecipeForMeal } from "@/lib/plan/suggest-day";

function emptySkip(): Record<PlanMeal, Set<string>> {
  return { breakfast: new Set(), lunch: new Set(), dinner: new Set(), snack: new Set() };
}

export function DayMealSuggestions({
  date,
  slots,
  recipes,
  onAccept,
}: {
  date: string;
  slots: CalendarSlot[];
  recipes: Recipe[];
  onAccept: (meal: PlanMeal, slug: string) => void;
}) {
  const [librarySlugs, setLibrarySlugs] = useState<string[]>([]);
  const [declined, setDeclined] = useState<Record<PlanMeal, Set<string>>>(emptySkip);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let active = true;
    listSavedLibrarySlugs()
      .then((slugs) => {
        if (active) setLibrarySlugs(slugs);
      })
      .catch(() => {
        if (active) setLibrarySlugs([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const suggestions = useMemo(
    () => suggestForDay(date, slots, recipes, librarySlugs, declined),
    [date, slots, recipes, librarySlugs, declined],
  );

  if (hidden || suggestions.length === 0) return null;

  function decline(meal: PlanMeal, slug: string) {
    setDeclined((current) => {
      const next = { ...current, [meal]: new Set(current[meal]) };
      next[meal].add(slug);
      return next;
    });
  }

  function declineAll() {
    setHidden(true);
  }

  return (
    <section className="mb-6 rounded-2xl border-2 border-brand/30 bg-blush-deep/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xl font-bold">Suggested for this day</h3>
        <Button variant="quiet" type="button" onClick={declineAll}>
          Hide suggestions
        </Button>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        Picks from recipes you saved and what is already on your plan this week. Accept to add or decline for another idea.
      </p>
      <ul className="mt-3 space-y-3">
        {suggestions.map(({ meal, recipe }) => (
          <li key={`${meal}-${recipe.slug}`} className="rounded-xl border border-border bg-card p-3">
            <p className="text-sm font-semibold capitalize">
              {mealShortLabel(meal)}: {recipe.title}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button type="button" onClick={() => onAccept(meal, recipe.slug)}>
                Use this
              </Button>
              <Button type="button" variant="secondary" onClick={() => decline(meal, recipe.slug)}>
                Decline
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MealSuggestionStrip({
  meal,
  date,
  slots,
  recipes,
  onAccept,
}: {
  meal: PlanMeal;
  date: string;
  slots: CalendarSlot[];
  recipes: Recipe[];
  onAccept: (slug: string) => void;
}) {
  const [librarySlugs, setLibrarySlugs] = useState<string[]>([]);
  const [declined, setDeclined] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    listSavedLibrarySlugs()
      .then((slugs) => {
        if (active) setLibrarySlugs(slugs);
      })
      .catch(() => {
        if (active) setLibrarySlugs([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const recipe = useMemo(
    () => suggestRecipeForMeal(meal, date, slots, recipes, librarySlugs, declined),
    [meal, date, slots, recipes, librarySlugs, declined],
  );

  const hasMeal = slots.some((slot) => slot.date === date && slot.meal === meal && slot.recipeSlug);
  if (hasMeal || !recipe) return null;

  return (
    <div className="mt-3 rounded-xl border border-dashed border-brand/40 bg-white/80 p-3">
      <p className="text-sm font-semibold">Suggested: {recipe.title}</p>
      <p className="mt-1 text-xs text-muted-foreground">From your saved recipes and recent plan.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="button" onClick={() => onAccept(recipe.slug)}>
          Use this
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            setDeclined((current) => new Set(current).add(recipe.slug));
          }}
        >
          Decline
        </Button>
      </div>
    </div>
  );
}