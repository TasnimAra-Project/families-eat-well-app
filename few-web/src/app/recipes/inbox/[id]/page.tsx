import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { loadInboxRecipe } from "@/app/recipes/inbox";

async function InboxRecipeGate({ id }: { id: string }) {
  await connection();
  const result = await loadInboxRecipe(id);
  if ("error" in result) {
    return (
      <main className="px-4 py-6">
        <p className="text-base">{result.error}</p>
        <Link href="/settings" className="mt-4 inline-block underline">
          Back to Settings
        </Link>
      </main>
    );
  }

  const { recipe, senderLabel } = result;

  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-6 sm:px-6">
      <p className="text-sm text-muted-foreground">
        Shared by {senderLabel} ·{" "}
        <Link href="/settings" className="underline">
          All notifications
        </Link>
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold">{recipe.title}</h1>
      <p className="mt-2 text-base capitalize">
        {recipe.meals.join(", ")} · Serves {recipe.servings}
        {recipe.total_min > 0 ? ` · ${recipe.total_min} min` : ""}
      </p>
      <section className="mt-6 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-xl font-bold">Ingredients</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-base">
          {recipe.ingredients.map((item) => (
            <li key={item.display}>{item.display}</li>
          ))}
        </ul>
      </section>
      {recipe.steps.length > 0 ? (
        <section className="mt-6 rounded-2xl border border-border bg-card p-5">
          <h2 className="font-display text-xl font-bold">Steps</h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-base">
            {recipe.steps.map((step, index) => (
              <li key={index}>{step.text}</li>
            ))}
          </ol>
        </section>
      ) : null}
      <p className="mt-6 text-sm text-muted-foreground">
        Run each ingredient through{" "}
        <Link href="/eat" className="underline">
          Can I eat this
        </Link>{" "}
        for your stage before cooking.
      </p>
    </main>
  );
}

export default function InboxRecipePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-blush" />}>
      <InboxRecipeFrame params={params} />
    </Suspense>
  );
}

async function InboxRecipeFrame({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return <InboxRecipeGate id={id} />;
}