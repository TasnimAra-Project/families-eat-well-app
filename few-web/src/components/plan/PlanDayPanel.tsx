"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { MealPicker } from "@/components/plan/MealPicker";
import { DayMealSuggestions } from "@/components/plan/DayMealSuggestions";
import { NutrientAdjust } from "@/components/plan/NutrientAdjust";
import { Button } from "@/components/ui/Button";
import type { Food, Recipe } from "@/data/types";
import { formatDayLabel, mealShortLabel, type CalendarSlot } from "@/lib/plan/calendar";
import { PLAN_MEALS, type PlanMeal } from "@/lib/plan/fill";
import type { OwnNutrition } from "@/lib/recipes/own";

export type PlanDayPanelProps = {
  date: string;
  slots: CalendarSlot[];
  recipes: Recipe[];
  foods: Food[];
  library: Recipe[];
  setLibrary: Dispatch<SetStateAction<Recipe[]>>;
  ownNutrition: Record<string, OwnNutrition>;
  setOwnNutrition: Dispatch<SetStateAction<Record<string, OwnNutrition>>>;
  lifeStage?: string | null;
  onClose: () => void;
  onPersist: (date: string, meal: PlanMeal, slug: string | null, message: string) => void;
  className?: string;
};

export function PlanDayPanel({
  date,
  slots,
  recipes,
  foods,
  library,
  setLibrary,
  setOwnNutrition,
  onClose,
  onPersist,
  className = "",
}: PlanDayPanelProps) {
  const [editing, setEditing] = useState<{ meal: PlanMeal } | null>(null);
  const bySlug = new Map(library.map((recipe) => [recipe.slug, recipe]));

  function slotOnDate(meal: PlanMeal): CalendarSlot {
    return slots.find((item) => item.date === date && item.meal === meal) ?? { date, meal, recipeSlug: null };
  }

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-[28px] border-2 border-rose bg-white ${className}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="plan-day-title"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-rose bg-blush-deep px-5 py-4">
        <h2 id="plan-day-title" className="font-display text-2xl font-bold">
          {formatDayLabel(date)}
        </h2>
        <Button variant="quiet" onClick={onClose}>
          Close
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
        <DayMealSuggestions
          date={date}
          slots={slots}
          recipes={library.length ? library : recipes}
          onAccept={(meal, slug) => {
            onPersist(date, meal, slug, "Added suggestion.");
          }}
        />
        <ul className="space-y-3">
          {PLAN_MEALS.map((meal) => {
            const slot = slotOnDate(meal);
            const title = slot.recipeSlug ? (bySlug.get(slot.recipeSlug)?.title ?? "Recipe") : null;
            const changing = editing?.meal === meal;
            return (
              <li key={meal} className="rounded-2xl border border-rose bg-blush p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold capitalize">
                    {mealShortLabel(meal)}
                    {title ? `: ${title}` : ": not chosen yet"}
                  </p>
                  <Button variant="secondary" onClick={() => setEditing(changing ? null : { meal })}>
                    {changing ? "Cancel" : title ? "Change" : "Choose"}
                  </Button>
                </div>
                {changing ? (
                  <div className="mt-3">
                    <MealPicker
                      title={`${formatDayLabel(date)} ${meal}`}
                      meal={meal}
                      recipes={library}
                      foods={foods}
                      dayLabel={formatDayLabel(date)}
                      planDate={date}
                      planSlots={slots}
                      onPick={(slug) => {
                        onPersist(date, meal, slug, "Saved.");
                        setEditing(null);
                      }}
                      onClear={() => {
                        onPersist(date, meal, null, "Cleared.");
                        setEditing(null);
                      }}
                      onReadyCustom={(recipe, nutrition) => {
                        setLibrary((current) => [recipe, ...current.filter((item) => item.slug !== recipe.slug)]);
                        if (nutrition) setOwnNutrition((current) => ({ ...current, [recipe.slug]: nutrition }));
                        onPersist(date, meal, recipe.slug, `Added ${recipe.title}.`);
                        setEditing(null);
                      }}
                    />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
        <NutrientAdjust
          anchorDate={date}
          slots={slots}
          recipes={library.length ? library : recipes}
          defaultScope="day"
          onApplySwap={(d, meal, slug) => onPersist(d, meal, slug, "Applied swap.")}
        />
      </div>
    </div>
  );
}