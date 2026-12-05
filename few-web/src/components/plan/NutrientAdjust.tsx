"use client";

import { useEffect, useState } from "react";
import {
  suggestNutrientAdjustments,
  type AdjustScope,
  type ExtraIngredientSuggestion,
  type IngredientSwapSuggestion,
  type RecipeSwapSuggestion,
} from "@/app/plan/adjust";
import { Button } from "@/components/ui/Button";
import { NUTRIENT_TARGETS, type NutrientId } from "@/data/nutrient-targets";
import type { Recipe } from "@/data/types";
import { scopeDates } from "@/lib/plan/calendar";
import type { CalendarSlot } from "@/lib/plan/calendar";
import type { PlanMeal } from "@/lib/plan/fill";
import {
  ingredientsAfterSwap,
  recipeIngredientLines,
  swapRecipeIngredientDiff,
} from "@/lib/plan/recipe-preview";
import { addGroceryLine } from "@/lib/grocery/store";

function SwapIngredientsPreview({ lines, title }: { lines: string[]; title: string }) {
  if (lines.length === 0) return null;
  return (
    <div className="mt-2">
      <p className="text-sm font-semibold">{title}</p>
      <ul className="mt-1 list-inside list-disc text-sm">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

export function NutrientAdjust({
  anchorDate,
  slots,
  recipes,
  onApplySwap,
  defaultScope = "week",
}: {
  anchorDate: string;
  slots: CalendarSlot[];
  recipes: Recipe[];
  onApplySwap: (date: string, meal: PlanMeal, slug: string) => void;
  defaultScope?: AdjustScope;
}) {
  const [nutrientId, setNutrientId] = useState<NutrientId>("iron");
  const [scope, setScope] = useState<AdjustScope>(defaultScope);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [swaps, setSwaps] = useState<RecipeSwapSuggestion[]>([]);
  const [ingredientSwaps, setIngredientSwaps] = useState<IngredientSwapSuggestion[]>([]);
  const [extras, setExtras] = useState<ExtraIngredientSuggestion[]>([]);
  const bySlug = new Map(recipes.map((recipe) => [recipe.slug, recipe]));

  useEffect(() => {
    setScope(defaultScope);
  }, [defaultScope, anchorDate]);

  async function run() {
    setBusy(true);
    setMessage(null);
    setSwaps([]);
    setIngredientSwaps([]);
    setExtras([]);
    const dates = new Set(scopeDates(anchorDate, scope));
    const planned = slots
      .filter((slot) => dates.has(slot.date) && slot.recipeSlug)
      .map((slot) => ({
        date: slot.date,
        meal: slot.meal,
        recipeSlug: slot.recipeSlug as string,
        title: bySlug.get(slot.recipeSlug as string)?.title ?? String(slot.recipeSlug),
      }));
    try {
      const result = await suggestNutrientAdjustments({
        nutrientId,
        scope,
        anchorDate,
        planned,
        recipes,
      });
      setSwaps(result.swaps);
      setIngredientSwaps(result.ingredientSwaps);
      setExtras(result.extras);
      setMessage(result.message);
      if (!result.ok && result.message) setMessage(result.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Suggestions did not load.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-[20px] border-2 border-rose bg-blush p-4" aria-label="Adjust nutrients">
      <h3 className="font-display text-xl font-bold">Adjust nutrients</h3>
      <p className="mt-2 text-base">
        Ask for recipe swaps and foods that add more of a nutrient. Suggestions use Gemini and only use recipes from your library.
      </p>
      <div className="mt-4 flex flex-wrap gap-4">
        <label className="flex min-w-[12rem] flex-col gap-2 text-base font-semibold">
          Nutrient
          <select
            value={nutrientId}
            onChange={(event) => setNutrientId(event.target.value as NutrientId)}
            className="min-h-11 rounded-2xl border-2 border-rose bg-white px-4 font-normal"
          >
            {NUTRIENT_TARGETS.map((nutrient) => (
              <option key={nutrient.id} value={nutrient.id}>
                {nutrient.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset className="flex flex-col gap-2 text-base font-semibold">
          <legend>Period</legend>
          <div className="flex flex-wrap gap-2 font-normal">
            {(
              [
                ["day", "This day"],
                ["week", "This week"],
                ["month", "This month"],
              ] as const
            ).map(([id, label]) => (
              <label key={id} className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-rose bg-white px-3">
                <input type="radio" name="adjust-scope" value={id} checked={scope === id} onChange={() => setScope(id)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <Button className="mt-4" onClick={() => void run()} disabled={busy}>
        {busy ? "Thinking..." : "Suggest changes"}
      </Button>
      {message ? (
        <p role="status" className="mt-3 text-base">
          {message}
        </p>
      ) : null}
      {swaps.length > 0 ? (
        <div className="mt-4">
          <h4 className="font-semibold">Recipe swaps</h4>
          <ul className="mt-2 space-y-3">
            {swaps.map((swap, index) => {
              const fromSlug = slots.find((s) => s.date === swap.date && s.meal === swap.meal)?.recipeSlug;
              const fromRecipe = fromSlug ? bySlug.get(fromSlug) : undefined;
              const toRecipe = bySlug.get(swap.toSlug);
              const diff = fromRecipe && toRecipe ? swapRecipeIngredientDiff(fromRecipe, toRecipe) : null;
              return (
                <li key={`${swap.date}-${swap.meal}-${index}`} className="rounded-2xl border border-rose bg-white p-3 text-base">
                  <p>
                    <span className="font-semibold capitalize">
                      {swap.date} {swap.meal}
                    </span>
                    : {swap.fromTitle || fromRecipe?.title || "current meal"} → {swap.toTitle}
                  </p>
                  {diff && (diff.removed.length > 0 || diff.added.length > 0) ? (
                    <div className="mt-2 space-y-1 text-sm">
                      {diff.removed.map((line) => (
                        <p key={`r-${line}`}>
                          <span className="font-semibold">Swap out:</span> {line}
                        </p>
                      ))}
                      {diff.added.map((line) => (
                        <p key={`a-${line}`}>
                          <span className="font-semibold">Swap in:</span> {line}
                        </p>
                      ))}
                    </div>
                  ) : null}
                  {swap.reason ? <p className="mt-1 text-sm">{swap.reason}</p> : null}
                  {toRecipe ? (
                    <SwapIngredientsPreview lines={recipeIngredientLines(toRecipe)} title={`After swap: ${toRecipe.title}`} />
                  ) : null}
                  <Button className="mt-2" variant="secondary" onClick={() => onApplySwap(swap.date, swap.meal, swap.toSlug)}>
                    Use this swap
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {ingredientSwaps.length > 0 ? (
        <div className="mt-4">
          <h4 className="font-semibold">Ingredient swaps</h4>
          <ul className="mt-2 space-y-3">
            {ingredientSwaps.map((swap, index) => {
              const recipe = bySlug.get(swap.recipeSlug);
              const after = recipe
                ? ingredientsAfterSwap(recipe, swap.fromIngredient, swap.toIngredient)
                : [`${swap.fromIngredient} → ${swap.toIngredient}`];
              return (
                <li key={`ing-${swap.date}-${index}`} className="rounded-2xl border border-rose bg-white p-3 text-base">
                  <p className="font-semibold capitalize">
                    {swap.date} {swap.meal}: {swap.recipeTitle}
                  </p>
                  <p className="mt-1 text-sm">
                    <span className="font-semibold">Change:</span> {swap.fromIngredient} → {swap.toIngredient}
                  </p>
                  {swap.reason ? <p className="mt-1 text-sm">{swap.reason}</p> : null}
                  <SwapIngredientsPreview lines={after} title="Recipe with this swap" />
                  <p className="mt-2 text-xs text-ink/80">Use this idea when you cook — we do not edit the saved recipe automatically.</p>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {extras.length > 0 ? (
        <div className="mt-4">
          <h4 className="font-semibold">Extra foods</h4>
          <ul className="mt-2 space-y-3">
            {extras.map((extra, index) => (
              <li key={`${extra.name}-${index}`} className="rounded-2xl border border-rose bg-white p-3 text-base">
                <p className="font-semibold">{extra.name}</p>
                {extra.serving ? <p className="text-sm">{extra.serving}</p> : null}
                {extra.when ? <p className="text-sm">When: {extra.when}</p> : null}
                {extra.reason ? <p className="mt-1 text-sm">{extra.reason}</p> : null}
                <Button
                  className="mt-2"
                  variant="secondary"
                  onClick={() =>
                    void addGroceryLine(extra.name).then(() => setMessage(`Added ${extra.name} to the grocery list.`))
                  }
                >
                  Add to grocery list
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}