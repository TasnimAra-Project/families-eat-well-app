"use client";



import { useEffect, useMemo, useState } from "react";

import { AddRecipe } from "@/components/plan/AddRecipe";

import { Button } from "@/components/ui/Button";

import type { Food, Recipe } from "@/data/types";

import { MealSuggestionStrip } from "@/components/plan/DayMealSuggestions";
import type { CalendarSlot } from "@/lib/plan/calendar";
import { listSavedLibrarySlugs } from "@/lib/recipes/saved-library";
import { type PlanMeal } from "@/lib/plan/fill";



export function MealPicker({

  title,

  meal,

  recipes,

  foods,

  dayLabel,

  onPick,

  onClear,

  onReadyCustom,

  onCancel,
  planDate,
  planSlots,

}: {

  title: string;

  meal: PlanMeal;

  recipes: Recipe[];

  foods: Food[];

  dayLabel: string;

  onPick: (slug: string) => void;

  onClear: () => void;

  onReadyCustom: (recipe: Recipe, nutrition?: import("@/lib/recipes/own").OwnNutrition) => void;

  onCancel?: () => void;

  planDate?: string;

  planSlots?: CalendarSlot[];

}) {

  const [panel, setPanel] = useState<"choose" | "saved" | "write" | "link">("choose");

  const [query, setQuery] = useState("");

  const [savedSlugs, setSavedSlugs] = useState<string[]>([]);



  useEffect(() => {

    let active = true;

    listSavedLibrarySlugs()

      .then((slugs) => {

        if (active) setSavedSlugs(slugs);

      })

      .catch(() => {

        if (active) setSavedSlugs([]);

      });

    return () => {

      active = false;

    };

  }, []);



  const filtered = recipes.filter((recipe) => {

    const matchesMeal = recipe.meals.includes(meal);

    const matchesQuery = recipe.title.toLowerCase().includes(query.trim().toLowerCase());

    return matchesMeal && matchesQuery;

  });



  const savedRecipes = useMemo(() => {

    return recipes.filter((recipe) => {

      if (!recipe.meals.includes(meal)) return false;

      if (recipe.slug.startsWith("mine-")) return true;

      return savedSlugs.includes(recipe.slug);

    });

  }, [recipes, meal, savedSlugs]);



  const savedFiltered = savedRecipes.filter((recipe) =>

    recipe.title.toLowerCase().includes(query.trim().toLowerCase()),

  );



  if (panel === "write" || panel === "link") {
    return (
      <AddRecipe
        foods={foods}
        dayLabel={dayLabel}
        meal={meal}
        mode={panel}
        onCancel={() => setPanel("choose")}
        onReady={(recipe, nutrition) => {
          setPanel("choose");
          onReadyCustom(recipe, nutrition ?? undefined);
        }}
      />
    );
  }

  if (panel === "saved") {

    return (

      <section className="rounded-[20px] border-2 border-rose bg-white p-4" aria-label={title}>

        <div className="flex flex-wrap items-center justify-between gap-2">

          <h2 className="font-display text-2xl font-bold">My saved recipes</h2>

          <Button variant="quiet" onClick={() => setPanel("choose")}>

            Back

          </Button>

        </div>

        <p className="mt-2 text-base">Recipes you added plus starters you saved from the app.</p>

        <label className="mt-3 flex flex-col gap-2 text-base font-semibold" htmlFor="saved-recipe-search">

          Search

          <input

            id="saved-recipe-search"

            value={query}

            onChange={(event) => setQuery(event.target.value)}

            className="min-h-11 rounded-2xl border-2 border-rose px-4 font-normal"

          />

        </label>

        <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">

          {savedFiltered.map((recipe) => (

            <li key={recipe.slug}>

              <button

                type="button"

                className="min-h-11 w-full rounded-2xl px-3 text-left text-base hover:bg-blush"

                onClick={() => onPick(recipe.slug)}

              >

                {recipe.title}

                {recipe.slug.startsWith("mine-") ? " (yours)" : " (from the app)"}

              </button>

            </li>

          ))}

          {savedFiltered.length === 0 ? <li className="text-base">No saved recipes for this meal yet.</li> : null}

        </ul>

      </section>

    );

  }



  return (

    <section className="rounded-[20px] border-2 border-rose bg-white p-4" aria-label={title}>

      <div className="flex flex-wrap items-center justify-between gap-2">

        <h2 className="font-display text-2xl font-bold">{title}</h2>

        {onCancel ? (

          <Button variant="quiet" onClick={onCancel}>

            Close

          </Button>

        ) : null}

      </div>

      {planDate && planSlots ? (
        <MealSuggestionStrip
          meal={meal}
          date={planDate}
          slots={planSlots}
          recipes={recipes}
          onAccept={onPick}
        />
      ) : null}
      <label className="mt-3 flex flex-col gap-2 text-base font-semibold" htmlFor="recipe-search">

        Search recipes

        <input

          id="recipe-search"

          value={query}

          onChange={(event) => setQuery(event.target.value)}

          className="min-h-11 rounded-2xl border-2 border-rose px-4 font-normal"

        />

      </label>

      <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">

        {filtered.map((recipe) => (

          <li key={recipe.slug}>

            <button type="button" className="min-h-11 w-full rounded-2xl px-3 text-left text-base hover:bg-blush" onClick={() => onPick(recipe.slug)}>

              {recipe.title}

            </button>

          </li>

        ))}

        {filtered.length === 0 ? <li className="text-base">No recipes match.</li> : null}

      </ul>

      <div className="mt-4 flex flex-wrap gap-3">

        <Button variant="secondary" onClick={onClear}>

          Clear this meal

        </Button>

        <Button variant="secondary" onClick={() => setPanel("saved")}>

          Pick from my saved recipes

        </Button>

        <Button variant="secondary" onClick={() => setPanel("write")}>

          Add a recipe

        </Button>

        <Button variant="secondary" onClick={() => setPanel("link")}>

          Add from a link

        </Button>

      </div>

    </section>

  );

}
