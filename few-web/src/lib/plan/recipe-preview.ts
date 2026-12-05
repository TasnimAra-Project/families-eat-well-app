import type { Ingredient, Recipe } from "@/data/types";

export function formatIngredientLine(ing: Ingredient): string {
  const bits: string[] = [];
  if (ing.amount != null && ing.unit) bits.push(`${ing.amount} ${ing.unit}`);
  bits.push(ing.display || ing.item);
  return bits.join(" ").trim();
}

export function recipeIngredientLines(recipe: Recipe): string[] {
  return recipe.ingredients.map(formatIngredientLine);
}

export function ingredientsAfterSwap(recipe: Recipe, fromIngredient: string, toIngredient: string): string[] {
  const needle = fromIngredient.trim().toLowerCase();
  if (!needle) return recipeIngredientLines(recipe);
  return recipe.ingredients.map((ing) => {
    const line = formatIngredientLine(ing);
    const hay = `${ing.item} ${ing.display} ${line}`.toLowerCase();
    if (!hay.includes(needle)) return line;
    const re = new RegExp(fromIngredient.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    return re.test(line) ? line.replace(re, toIngredient) : `${line} (swap ${fromIngredient} → ${toIngredient})`;
  });
}

export function swapRecipeIngredientDiff(from: Recipe, to: Recipe): { removed: string[]; added: string[] } {
  const fromSet = new Set(from.ingredients.map((ing) => (ing.display || ing.item).toLowerCase()));
  const toSet = new Set(to.ingredients.map((ing) => (ing.display || ing.item).toLowerCase()));
  const removed: string[] = [];
  const added: string[] = [];
  for (const ing of from.ingredients) {
    const key = (ing.display || ing.item).toLowerCase();
    if (!toSet.has(key)) removed.push(formatIngredientLine(ing));
  }
  for (const ing of to.ingredients) {
    const key = (ing.display || ing.item).toLowerCase();
    if (!fromSet.has(key)) added.push(formatIngredientLine(ing));
  }
  return { removed, added };
}