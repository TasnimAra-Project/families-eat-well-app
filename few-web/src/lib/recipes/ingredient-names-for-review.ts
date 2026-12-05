export function ingredientNamesForReview(ingredients: { item: string; display: string }[]): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const ing of ingredients) {
    const key = (ing.item || ing.display).trim().toLowerCase();
    if (key.length < 2 || seen.has(key)) continue;
    seen.add(key);
    names.push(ing.display || ing.item);
  }
  return names.slice(0, 24);
}