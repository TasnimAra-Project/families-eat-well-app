import { Suspense } from "react";
import { connection } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

type SharedRecipe = {
  title: string;
  source_url: string | null;
  source_label: string | null;
  ingredients: { display?: string; item?: string }[];
  steps: { text?: string }[];
  servings: number | null;
  total_min: number | null;
  meals: string[] | null;
};

async function RecipeShareGate({ token }: { token: string }) {
  await connection();
  const supabase = await createServerSupabase();
  if (!supabase) {
    return <p className="text-base">This recipe cannot be opened until the database is connected.</p>;
  }

  const { data, error } = await supabase.rpc("shared_recipe", { share_token: token });
  if (error) return <p className="text-base">This link could not be opened. {error.message}</p>;
  if (!data) return <p className="text-base">This recipe link is not active.</p>;

  const recipe = data as SharedRecipe;
  const ingredients = Array.isArray(recipe.ingredients) ? recipe.ingredients : [];
  const steps = Array.isArray(recipe.steps) ? recipe.steps : [];

  return (
    <article className="rounded-2xl border border-border bg-card p-5 shadow-soft">
      <h2 className="font-display text-2xl font-bold">{recipe.title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {recipe.servings ? `Serves ${recipe.servings}` : ""}
        {recipe.total_min ? ` · About ${recipe.total_min} minutes` : ""}
        {recipe.meals?.length ? ` · ${recipe.meals.join(", ")}` : ""}
      </p>
      {recipe.source_url ? (
        <p className="mt-2 text-sm">
          Source:{" "}
          <a href={recipe.source_url} className="underline">
            {recipe.source_label ?? recipe.source_url}
          </a>
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">Shared from someone&apos;s saved recipes.</p>
      )}
      <section className="mt-6">
        <h3 className="font-display text-xl font-bold">Ingredients</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-base">
          {ingredients.map((item, index) => (
            <li key={`${item.display ?? item.item ?? index}`}>{item.display ?? item.item ?? "Ingredient"}</li>
          ))}
        </ul>
      </section>
      {steps.length > 0 ? (
        <section className="mt-6">
          <h3 className="font-display text-xl font-bold">Steps</h3>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-base">
            {steps.map((step, index) => (
              <li key={index}>{step.text ?? ""}</li>
            ))}
          </ol>
        </section>
      ) : null}
    </article>
  );
}

export default function RecipeSharePage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-blush" />}>
      <RecipeShareFrame params={params} />
    </Suspense>
  );
}

async function RecipeShareFrame({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  return (
    <main id="main" className="mx-auto min-h-full max-w-2xl px-4 py-6 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Shared recipe</h1>
      <p className="mt-2 mb-6 text-base">A friend shared this recipe from Families Eat Well. Check food safety for your stage before cooking.</p>
      <RecipeShareGate token={token} />
    </main>
  );
}