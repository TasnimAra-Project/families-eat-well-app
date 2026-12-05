"use server";

import { reviewFoods, type ReviewedFood } from "@/app/eat/review";
import { ingredientNamesForReview } from "@/lib/recipes/ingredient-names-for-review";

export async function reviewIngredientsBeforeSave(lines: { item: string; display: string }[]): Promise<{
  checks: ReviewedFood[];
  blocking: string[];
  suggestions: string[];
}> {
  const names = ingredientNamesForReview(lines);
  if (names.length === 0) return { checks: [], blocking: [], suggestions: [] };
  const checks = await reviewFoods(names);
  const blocking: string[] = [];
  const suggestions: string[] = [];
  for (const item of checks) {
    if (item.verdict === "avoid") blocking.push(`${item.name}: ${item.reason ?? "Official guidance says to avoid."}`);
    else if (item.verdict === "limit" || item.verdict === "okay_if_prepared")
      suggestions.push(
        `${item.name}: ${item.safeVersion ?? item.reason ?? "Check preparation or serving limits before using this recipe."}`,
      );
  }
  return { checks, blocking, suggestions };
}