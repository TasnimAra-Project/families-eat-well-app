export const PLAN_MEALS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type PlanMeal = (typeof PLAN_MEALS)[number];
export type PlanSlot = { day: number; meal: PlanMeal; recipeSlug: string | null };
