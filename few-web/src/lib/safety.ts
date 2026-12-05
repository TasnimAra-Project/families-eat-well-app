import type { Food } from "@/data/types";

export function foodBySlug(foods: Food[], slug: string | null) {
  if (!slug) return null;
  return foods.find((food) => food.slug === slug) ?? null;
}
