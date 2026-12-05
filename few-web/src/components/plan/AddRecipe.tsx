"use client";

import { RecipeImporter } from "@/components/recipes/RecipeImporter";
import type { Food, Meal, Recipe } from "@/data/types";
import type { OwnNutrition } from "@/lib/recipes/own";

export function AddRecipe({
  foods,
  dayLabel,
  meal,
  mode,
  onCancel,
  onReady,
}: {
  foods: Food[];
  dayLabel: string;
  meal: Meal;
  mode: "write" | "link";
  onCancel: () => void;
  onReady: (recipe: Recipe, nutrition: OwnNutrition | null) => void;
}) {
  return (
    <RecipeImporter
      foods={foods}
      defaultMeal={meal}
      dayLabel={dayLabel}
      lockMode={mode}
      compactTitle={mode === "link" ? "Add from a link" : "Add a recipe"}
      onCancel={onCancel}
      onSaved={onReady}
    />
  );
}