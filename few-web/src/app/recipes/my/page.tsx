import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { MyRecipesHub } from "@/components/recipes/MyRecipesHub";
import { seedData } from "@/data";
import type { Recipe } from "@/data/types";
import { recipeFromRow } from "@/lib/recipes/own";
import { createServerSupabase } from "@/lib/supabase/server";

async function MyRecipesGate() {
  await connection();
  const supabase = await createServerSupabase();
  if (!supabase) redirect("/");
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login?next=/recipes/my");

  const [ownResult, savesResult] = await Promise.all([
    supabase
      .from("user_recipes")
      .select("id, title, source_url, ingredients, steps, servings, total_min, meals, nutrition")
      .eq("user_id", userData.user.id)
      .order("created_at", { ascending: false }),
    supabase.from("saved_library_recipes").select("recipe_slug").eq("user_id", userData.user.id).order("created_at", { ascending: false }),
  ]);

  if (ownResult.error) {
    return (
      <main className="px-4 py-6">
        <p className="text-base">Your saved recipes could not be loaded. {ownResult.error.message}</p>
      </main>
    );
  }

  const bySlug = new Map(seedData.recipes.map((recipe) => [recipe.slug, recipe]));
  const librarySaved: Recipe[] = (savesResult.data ?? [])
    .map((row) => bySlug.get(String(row.recipe_slug)))
    .filter((recipe): recipe is Recipe => recipe !== undefined);

  const addedByMe = (ownResult.data ?? []).map((row) =>
    recipeFromRow({
      id: row.id as string,
      title: row.title as string,
      source_url: row.source_url as string | null,
      ingredients: row.ingredients,
      steps: row.steps,
      servings: row.servings as number | null,
      total_min: row.total_min as number | null,
      meals: row.meals as string[] | null,
      nutrition: row.nutrition as import("@/lib/recipes/own").OwnNutrition | null,
    }),
  );

  return <MyRecipesHub foods={seedData.foods} librarySaved={librarySaved} addedByMe={addedByMe} />;
}

export default function MyRecipesPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-blush" />}>
      <MyRecipesGate />
    </Suspense>
  );
}