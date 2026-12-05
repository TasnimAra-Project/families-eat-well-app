"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { reviewFoods, type ReviewedFood } from "@/app/eat/review";
import { ReviewedFoodCard } from "@/components/eat/ReviewedFoodCard";
import { Button } from "@/components/ui/Button";
import type { Food, Recipe } from "@/data/types";
import { checkRecipe } from "@/lib/safety/check";
import { matchFood } from "@/lib/safety/check";

function recipeLinks(name: string, foods: Food[], recipes: Recipe[]) {
  const food = matchFood(foods, name);
  if (!food || food.verdict === "avoid") return [];
  return recipes.filter((recipe) => {
    const used = recipe.ingredients.some(
      (ingredient) => ingredient.food_slug === food.slug || ingredient.alternate_food_slug === food.slug,
    );
    if (!used) return false;
    const line = checkRecipe(recipe, foods).ingredients.find((item) => item.foodSlug === food.slug);
    return line?.label === "Okay";
  });
}

export function EatFoodCheck({
  foods,
  recipes,
  initialQuery = "",
}: {
  foods: Food[];
  recipes: Recipe[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [result, setResult] = useState<ReviewedFood | null>(null);

  async function runCheck(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < 2) {
      setStatus("Type at least 2 characters.");
      return;
    }
    setBusy(true);
    setStatus("Checking our list, then official guidance.");
    setResult(null);
    try {
      const [item] = await reviewFoods([trimmed]);
      setResult(item ?? null);
      if (item?.verdict && item.verdict !== "unknown") {
        setStatus(null);
      } else {
        setStatus("No clear answer from official pages yet. Use the links below or ask your doctor or midwife.");
      }
    } catch {
      setStatus("The check did not finish. Try again.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!initialQuery.trim()) return;
    const timer = window.setTimeout(() => {
      void runCheck(initialQuery);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const linked = result ? recipeLinks(result.name, foods, recipes) : [];

  return (
    <div className="rounded-[2rem] border border-border bg-card p-5 shadow-soft sm:p-8">
      <form
        role="search"
        aria-label="Can I eat this?"
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          void runCheck(query);
        }}
      >
        <div className="flex-1">
          <label htmlFor="eat-food-check" className="mb-2 block font-display text-xl font-bold sm:text-2xl">
            Type any food
          </label>
          <p id="eat-food-hint" className="mb-3 text-muted-foreground">
            For example a cheese, a fish, a drink, or a lunch meat.
          </p>
          <input
            id="eat-food-check"
            type="search"
            value={query}
            placeholder="e.g. smoked salmon"
            autoComplete="off"
            aria-describedby="eat-food-hint"
            onChange={(event) => setQuery(event.target.value)}
            className="h-14 w-full rounded-full border-2 border-input bg-background px-4 text-lg placeholder:text-muted-foreground focus-visible:border-brand-deep"
          />
        </div>
        <Button type="submit" disabled={busy} className="h-14 min-h-14 shrink-0 px-7 text-lg">
          {busy ? "Checking" : "Check"}
        </Button>
      </form>
      {status ? (
        <p role="status" className="mt-3 text-base">
          {status}
        </p>
      ) : null}
      {result ? (
        <div className="mt-6">
          <ReviewedFoodCard item={result} large />
          {linked.length > 0 ? (
            <>
              <h2 className="mt-6 font-display text-2xl font-bold">Recipes</h2>
              <ul className="mt-2 space-y-2 text-base">
                {linked.map((recipe) => (
                  <li key={recipe.slug}>
                    <Link className="underline" href={`/recipes?recipe=${recipe.slug}`}>
                      {recipe.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}