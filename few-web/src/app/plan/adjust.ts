"use server";

import { geminiGenerateUrl } from "@/lib/gemini";
import type { Recipe } from "@/data/types";
import { NUTRIENT_TARGETS, type NutrientId } from "@/data/nutrient-targets";
import type { PlanMeal } from "@/lib/plan/fill";

export type AdjustScope = "day" | "week" | "month";

export type MealInPlan = {
  date: string;
  meal: PlanMeal;
  recipeSlug: string;
  title: string;
};

export type RecipeSwapSuggestion = {
  date: string;
  meal: PlanMeal;
  fromTitle: string;
  toSlug: string;
  toTitle: string;
  reason: string;
};

export type ExtraIngredientSuggestion = {
  name: string;
  serving: string;
  when: string;
  reason: string;
};

export type IngredientSwapSuggestion = {
  date: string;
  meal: PlanMeal;
  recipeSlug: string;
  recipeTitle: string;
  fromIngredient: string;
  toIngredient: string;
  reason: string;
};

export type AdjustResult = {
  ok: boolean;
  message: string | null;
  swaps: RecipeSwapSuggestion[];
  ingredientSwaps: IngredientSwapSuggestion[];
  extras: ExtraIngredientSuggestion[];
};

type ModelPayload = {
  swaps?: {
    date?: unknown;
    meal?: unknown;
    from_title?: unknown;
    to_slug?: unknown;
    reason?: unknown;
  }[];
  extras?: { name?: unknown; serving?: unknown; when?: unknown; reason?: unknown }[];
  ingredient_swaps?: {
    date?: unknown;
    meal?: unknown;
    recipe_slug?: unknown;
    from_ingredient?: unknown;
    to_ingredient?: unknown;
    reason?: unknown;
  }[];
};

function catalog(recipes: Recipe[]) {
  return recipes.map((recipe) => `${recipe.slug} | ${recipe.title} | meals: ${recipe.meals.join(", ")}`).join("\n");
}

function validMeal(value: unknown): value is PlanMeal {
  return value === "breakfast" || value === "lunch" || value === "dinner" || value === "snack";
}

export async function suggestNutrientAdjustments(input: {
  nutrientId: NutrientId;
  scope: AdjustScope;
  anchorDate: string;
  planned: MealInPlan[];
  recipes: Recipe[];
}): Promise<AdjustResult> {
  const empty: AdjustResult = { ok: false, message: null, swaps: [], ingredientSwaps: [], extras: [] };
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    return { ...empty, message: "Add GEMINI_API_KEY to .env.local, then restart the dev server." };
  }
  const nutrient = NUTRIENT_TARGETS.find((item) => item.id === input.nutrientId);
  if (!nutrient) return { ...empty, message: "That nutrient is not available." };
  if (input.planned.length === 0) {
    return { ...empty, message: "Choose some meals in this period first." };
  }

  const slugSet = new Set(input.recipes.map((recipe) => recipe.slug));
  const prompt = [
    `The user wants more ${nutrient.name} in their meal plan (${input.scope}, starting ${input.anchorDate}).`,
    "This is a pregnancy and breastfeeding recipe app. Do not say a food is safe, unsafe, or okay. Do not give medical advice.",
    `Suggest recipe swaps only. to_slug must be from the recipe list below. Swaps should replace a meal already on the plan (use the same date and meal).`,
    "Also suggest ingredient swaps inside a recipe already on the plan (same date, meal, and recipe_slug): one grocery ingredient replaced with another that adds more of the nutrient. Use exact ingredient names from the recipe when possible.",
    "Also suggest extra foods or ingredients they could add (serving size and when to eat them). Use common grocery names.",
    `Return JSON only: {"swaps":[{"date":"YYYY-MM-DD","meal":"breakfast|lunch|dinner|snack","from_title":string,"to_slug":string,"reason":string}],"ingredient_swaps":[{"date":"YYYY-MM-DD","meal":"breakfast|lunch|dinner|snack","recipe_slug":string,"from_ingredient":string,"to_ingredient":string,"reason":string}],"extras":[{"name":string,"serving":string,"when":string,"reason":string}]}`,
    "Limit to 4 swaps, 4 ingredient_swaps, and 4 extras.",
    "Current meals in scope:",
    input.planned.map((item) => `${item.date} ${item.meal}: ${item.title} (${item.recipeSlug})`).join("\n"),
    "Recipe library:",
    catalog(input.recipes),
  ].join("\n\n");

  try {
    const response = await fetch(geminiGenerateUrl(), {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
      }),
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) return { ...empty, message: "Gemini did not answer. Try again in a moment." };
    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) return { ...empty, message: "Could not read suggestions." };
    const parsed = JSON.parse(text.slice(start, end + 1)) as ModelPayload;

    const bySlug = new Map(input.recipes.map((recipe) => [recipe.slug, recipe.title]));
    const plannedKeys = new Set(input.planned.map((item) => `${item.date}|${item.meal}`));

    const swaps: RecipeSwapSuggestion[] = [];
    for (const row of parsed.swaps ?? []) {
      const date = typeof row.date === "string" ? row.date.slice(0, 10) : "";
      const meal = row.meal;
      const toSlug = typeof row.to_slug === "string" ? row.to_slug : "";
      const fromTitle = typeof row.from_title === "string" ? row.from_title : "";
      const reason = typeof row.reason === "string" ? row.reason : "";
      if (!date || !validMeal(meal) || !slugSet.has(toSlug) || !plannedKeys.has(`${date}|${meal}`)) continue;
      const toTitle = bySlug.get(toSlug) ?? toSlug;
      swaps.push({ date, meal, fromTitle, toSlug, toTitle, reason });
    }

    const plannedByKey = new Map(input.planned.map((item) => [`${item.date}|${item.meal}`, item]));

    const ingredientSwaps: IngredientSwapSuggestion[] = [];
    for (const row of parsed.ingredient_swaps ?? []) {
      const date = typeof row.date === "string" ? row.date.slice(0, 10) : "";
      const meal = row.meal;
      const recipeSlug = typeof row.recipe_slug === "string" ? row.recipe_slug : "";
      const fromIngredient = typeof row.from_ingredient === "string" ? row.from_ingredient.trim() : "";
      const toIngredient = typeof row.to_ingredient === "string" ? row.to_ingredient.trim() : "";
      const reason = typeof row.reason === "string" ? row.reason : "";
      const planned = plannedByKey.get(`${date}|${meal}`);
      if (!date || !validMeal(meal) || !fromIngredient || !toIngredient || !planned) continue;
      if (planned.recipeSlug !== recipeSlug) continue;
      ingredientSwaps.push({
        date,
        meal,
        recipeSlug: planned.recipeSlug,
        recipeTitle: planned.title,
        fromIngredient,
        toIngredient,
        reason,
      });
    }

    const extras: ExtraIngredientSuggestion[] = [];
    for (const row of parsed.extras ?? []) {
      const name = typeof row.name === "string" ? row.name.trim() : "";
      if (!name) continue;
      extras.push({
        name,
        serving: typeof row.serving === "string" ? row.serving : "",
        when: typeof row.when === "string" ? row.when : "",
        reason: typeof row.reason === "string" ? row.reason : "",
      });
    }

    return {
      ok: true,
      message:
        swaps.length + ingredientSwaps.length + extras.length === 0
          ? "No swaps matched your plan. Try another nutrient or add more meals."
          : null,
      swaps,
      ingredientSwaps,
      extras,
    };
  } catch {
    return { ...empty, message: "The request timed out. Try again." };
  }
}