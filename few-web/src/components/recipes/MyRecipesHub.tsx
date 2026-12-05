"use client";



import { useMemo, useState } from "react";

import Link from "next/link";

import { Button } from "@/components/ui/Button";

import { PageIntro } from "@/components/site/PageIntro";

import { RecipeImporter } from "@/components/recipes/RecipeImporter";

import type { Food, Recipe } from "@/data/types";

import { sendRecipeInApp } from "@/app/recipes/inbox";

import { deleteOwnRecipe, type OwnNutrition } from "@/lib/recipes/own";

import { removeLibrarySave } from "@/lib/recipes/saved-library";
import { friendlyDbError } from "@/lib/supabase/schema-hint";



type SavedEntry = { recipe: Recipe; nutrition: OwnNutrition | null };



export function MyRecipesHub({

  foods,

  librarySaved,

  addedByMe,

}: {

  foods: Food[];

  librarySaved: Recipe[];

  addedByMe: SavedEntry[];

}) {

  const [mine, setMine] = useState(addedByMe);

  const [library, setLibrary] = useState(librarySaved);

  const [tab, setTab] = useState<"mine" | "library">("mine");

  const [adding, setAdding] = useState(false);

  const [status, setStatus] = useState<string | null>(null);

  const [shareFor, setShareFor] = useState<string | null>(null);

  const [shareEmail, setShareEmail] = useState("");



  const visible = useMemo(() => (tab === "mine" ? mine : library.map((recipe) => ({ recipe, nutrition: null as OwnNutrition | null }))), [tab, mine, library]);



  async function shareInApp(slug: string) {

    setStatus("Sending…");

    const result = await sendRecipeInApp(slug, shareEmail);

    if ("error" in result) {

      setStatus(friendlyDbError(result.error));

      return;

    }

    setStatus("Recipe sent. They will see it in Settings.");

    setShareFor(null);

    setShareEmail("");

  }



  async function removeMine(recipe: Recipe) {

    if (!window.confirm(`Remove “${recipe.title}”?`)) return;

    setStatus("Removing…");

    try {

      await deleteOwnRecipe(recipe.slug);

      setMine((current) => current.filter((item) => item.recipe.slug !== recipe.slug));

      setStatus(null);

    } catch (error) {

      setStatus(error instanceof Error ? error.message : "Could not remove this recipe.");

    }

  }



  async function removeLibrary(slug: string) {

    setStatus("Removing…");

    try {

      await removeLibrarySave(slug);

      setLibrary((current) => current.filter((recipe) => recipe.slug !== slug));

      setStatus(null);

    } catch (error) {

      setStatus(error instanceof Error ? error.message : "Could not remove this save.");

    }

  }



  return (

    <main id="main" className="mx-auto min-h-full max-w-3xl px-4 py-6 sm:px-6">

      <PageIntro eyebrow="My recipes" title="What you saved" />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

        <div className="flex flex-wrap gap-2">

          <Button variant={tab === "mine" ? "primary" : "secondary"} onClick={() => setTab("mine")}>

            Added by me ({mine.length})

          </Button>

          <Button variant={tab === "library" ? "primary" : "secondary"} onClick={() => setTab("library")}>

            Saved from the app ({library.length})

          </Button>

        </div>

        <Button onClick={() => setAdding((value) => !value)}>{adding ? "Close add" : "Add recipe"}</Button>

      </div>

      <p className="mb-4 text-sm text-muted-foreground">

        <Link href="/recipes" className="underline">

          Browse the starter recipe library

        </Link>

      </p>

      {adding ? (

        <div className="mb-8">

          <RecipeImporter

            foods={foods}

            onSaved={(recipe, nutrition) => {

              setMine((current) => [{ recipe, nutrition }, ...current]);

              setAdding(false);

              setTab("mine");

            }}

            onDeclined={() => {

              setAdding(false);

              setStatus("Recipe not saved.");

            }}

          />

        </div>

      ) : null}

      {visible.length === 0 ? (

        <p className="rounded-2xl border border-border bg-card px-4 py-6 text-base">

          {tab === "mine"

            ? "Nothing added yet. Use Add recipe to type one or paste a link."

            : "Save recipes from Browse recipes with “Save to My recipes”."}

        </p>

      ) : (

        <ul className="space-y-4">

          {visible.map(({ recipe, nutrition }) => (

            <li key={recipe.slug} className="rounded-2xl border border-border bg-card p-4 shadow-soft">

              <div className="flex flex-wrap items-start justify-between gap-3">

                <div>

                  <h2 className="font-display text-xl font-bold">{recipe.title}</h2>

                  <p className="mt-1 text-sm text-muted-foreground capitalize">

                    {recipe.meals.join(", ")} · Serves {recipe.servings}

                    {recipe.total_min > 0 ? ` · ${recipe.total_min} min` : ""}

                  </p>

                  {recipe.source_document.startsWith("http") ? (

                    <a href={recipe.source_document} className="mt-1 block text-sm underline">

                      Original page

                    </a>

                  ) : null}

                </div>

                <div className="flex flex-wrap gap-2">

                  {tab === "mine" && recipe.slug.startsWith("mine-") ? (

                    <Button variant="secondary" onClick={() => setShareFor((current) => (current === recipe.slug ? null : recipe.slug))}>

                      Share in the app

                    </Button>

                  ) : null}

                  <Button

                    variant="quiet"

                    onClick={() => void (tab === "mine" ? removeMine(recipe) : removeLibrary(recipe.slug))}

                  >

                    Remove

                  </Button>

                </div>

              </div>

              {shareFor === recipe.slug ? (

                <form

                  className="mt-3 flex flex-wrap items-end gap-2 border-t border-border pt-3"

                  onSubmit={(event) => {

                    event.preventDefault();

                    void shareInApp(recipe.slug);

                  }}

                >

                  <label className="flex min-w-[14rem] flex-1 flex-col gap-1 text-sm font-semibold" htmlFor={`share-${recipe.slug}`}>

                    Their login email

                    <input

                      id={`share-${recipe.slug}`}

                      type="email"

                      required

                      value={shareEmail}

                      onChange={(event) => setShareEmail(event.target.value)}

                      placeholder="name@email.com"

                      className="min-h-11 rounded-2xl border-2 border-input bg-background px-3 font-normal"

                    />

                  </label>

                  <Button type="submit">Send</Button>

                </form>

              ) : null}

              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">

                {recipe.ingredients.slice(0, 8).map((item) => (

                  <li key={item.display}>{item.display}</li>

                ))}

                {recipe.ingredients.length > 8 ? <li>…and {recipe.ingredients.length - 8} more</li> : null}

              </ul>

              {nutrition ? (

                <p className="mt-2 text-xs text-muted-foreground">Nutrients saved with this recipe for planning.</p>

              ) : null}

            </li>

          ))}

        </ul>

      )}

      {status ? (

        <p role="status" className="mt-4 text-base">

          {status}

        </p>

      ) : null}

    </main>

  );

}
