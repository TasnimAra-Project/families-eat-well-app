"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ReviewedFoodCard } from "@/components/eat/ReviewedFoodCard";
import { reviewIngredientsBeforeSave } from "@/app/recipes/safety";
import type { Food, Meal, Recipe, Step } from "@/data/types";
import { NUTRIENT_TARGETS } from "@/data/nutrient-targets";
import { measureRecipe, previewRecipeLink, type PageDraft } from "@/app/plan/incoming";
import { ingredientFromLine } from "@/lib/recipes/lines";
import { saveOwnRecipe, type OwnNutrition } from "@/lib/recipes/own";
import type { ReviewedFood } from "@/app/eat/review";

const MEALS: Meal[] = ["breakfast", "lunch", "dinner", "snack"];

type Phase = "input" | "preview" | "safety";

export function RecipeImporter({
  foods,
  defaultMeal = "dinner",
  dayLabel,
  compactTitle,
  lockMode,
  onCancel,
  onSaved,
  onDeclined,
}: {
  foods: Food[];
  defaultMeal?: Meal;
  dayLabel?: string;
  compactTitle?: string;
  lockMode?: "write" | "link";
  onCancel?: () => void;
  onSaved: (recipe: Recipe, nutrition: OwnNutrition | null) => void;
  onDeclined?: () => void;
}) {
  const [mode, setMode] = useState<"write" | "link">(lockMode ?? "write");
  const [phase, setPhase] = useState<Phase>("input");
  const [title, setTitle] = useState("");
  const [servings, setServings] = useState("2");
  const [minutes, setMinutes] = useState("20");
  const [meals, setMeals] = useState<Meal[]>([defaultMeal]);
  const [ingredientText, setIngredientText] = useState("");
  const [stepText, setStepText] = useState("");
  const [link, setLink] = useState("");
  const [draft, setDraft] = useState<PageDraft | null>(null);
  const [pageNutrition, setPageNutrition] = useState<OwnNutrition>({});
  const [nutrition, setNutrition] = useState<OwnNutrition | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [checks, setChecks] = useState<ReviewedFood[] | null>(null);
  const [blocking, setBlocking] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);

  function toggleMeal(next: Meal) {
    setMeals((current) => (current.includes(next) ? current.filter((item) => item !== next) : [...current, next]));
  }

  function mergePageNutrition(found: PageDraft) {
    const merged: OwnNutrition = {};
    for (const nutrient of NUTRIENT_TARGETS) {
      const listed = found.pageNutrition[nutrient.id];
      if (typeof listed === "number") merged[nutrient.id] = listed;
    }
    return Object.keys(merged).length > 0 ? merged : null;
  }

  async function buildWrittenDraft() {
    const ingredients = ingredientText
      .split("\n")
      .map((line) => ingredientFromLine(line, foods))
      .filter((item) => item !== null);
    if (!title.trim() || ingredients.length === 0) {
      setStatus("Add a name and at least one ingredient.");
      return;
    }
    setPending(true);
    setStatus("Reading ingredients.");
    const count = Number(servings) > 0 ? Number(servings) : 1;
    const measured = await measureRecipe(ingredients, count, { maxLookups: 10 });
    setNutrition(measured.calculated ? measured.totals : null);
    setPageNutrition({});
    setNote(measured.message);
    setDraft({
      title: title.trim(),
      sourceUrl: "",
      servings: count,
      totalMin: Number(minutes) > 0 ? Number(minutes) : 0,
      ingredients,
      steps: stepText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((text) => ({ text, timer_seconds: null })),
      pageNutrition: {},
    });
    setPhase("preview");
    setPending(false);
    setStatus(null);
  }

  async function buildLinkDraft() {
    setPending(true);
    setStatus("Opening that page.");
    setDraft(null);
    const found = await previewRecipeLink(link);
    if ("error" in found) {
      setPending(false);
      setStatus(found.error);
      return;
    }
    setNutrition(mergePageNutrition(found));
    setPageNutrition(found.pageNutrition);
    setNote("Nutrients from the page are shown when available. USDA lookups run with the safety check.");
    setDraft(found);
    setTitle(found.title);
    setMeals([defaultMeal]);
    setPhase("preview");
    setPending(false);
    setStatus(null);
  }

  async function runSafetyCheck() {
    if (!draft) return;
    setPending(true);
    setStatus("Running Can I eat this on each ingredient.");
    setChecks(null);
    try {
      const nutrientJob =
        nutrition && Object.keys(nutrition).length > 0
          ? Promise.resolve(null)
          : measureRecipe(draft.ingredients, draft.servings, { maxLookups: 10 });
      const [result, measured] = await Promise.all([reviewIngredientsBeforeSave(draft.ingredients), nutrientJob]);
      if (measured?.calculated) {
        const merged: OwnNutrition = { ...measured.totals };
        for (const nutrient of NUTRIENT_TARGETS) {
          const listed = pageNutrition[nutrient.id];
          if (typeof listed === "number") merged[nutrient.id] = listed;
        }
        setNutrition(Object.keys(merged).length > 0 ? merged : null);
        setNote(measured.message);
      }
      setChecks(result.checks);
      setBlocking(result.blocking);
      setSuggestions(result.suggestions);
      setPhase("safety");
      setStatus(
        result.blocking.length > 0
          ? "This recipe has ingredients marked Avoid. Edit the list or remove those foods before saving."
          : result.suggestions.length > 0
            ? null
            : "No problems found in the safety check.",
      );
    } catch {
      setStatus("The safety check did not finish. Try again.");
    } finally {
      setPending(false);
    }
  }

  async function confirmSave() {
    if (!draft) return;
    if (blocking.length > 0) {
      setStatus("Remove or change Avoid ingredients before saving.");
      return;
    }
    const chosen = meals.length > 0 ? meals : [defaultMeal];
    setPending(true);
    setStatus("Saving this recipe.");
    try {
      const steps: Step[] = draft.steps;
      const saved = await saveOwnRecipe({
        title: draft.title,
        sourceUrl: draft.sourceUrl || null,
        ingredients: draft.ingredients,
        steps,
        servings: draft.servings,
        totalMin: draft.totalMin,
        meals: chosen,
        nutrition,
      });
      onSaved(saved.recipe, saved.nutrition);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The recipe was not saved.");
      setPending(false);
    }
  }

  function declineRecipe() {
    setDraft(null);
    setPhase("input");
    setChecks(null);
    setBlocking([]);
    setSuggestions([]);
    setStatus("Recipe not saved.");
    onDeclined?.();
    onCancel?.();
  }

  const heading = compactTitle ?? (mode === "link" ? "Add from a link" : "Add your own recipe");

  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden rounded-[1.5rem] border border-border bg-card p-5 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-2xl font-bold">{heading}</h3>
        {onCancel ? (
          <button type="button" className="text-base underline" onClick={onCancel}>
            Back
          </button>
        ) : null}
      </div>
      {phase === "input" ? (
        <>
          {!lockMode ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant={mode === "write" ? "primary" : "secondary"} onClick={() => setMode("write")}>
                Write a recipe
              </Button>
              <Button variant={mode === "link" ? "primary" : "secondary"} onClick={() => setMode("link")}>
                From a web link
              </Button>
            </div>
          ) : null}
          {mode === "link" ? (
            <form
              className="mt-4 flex flex-wrap items-end gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                void buildLinkDraft();
              }}
            >
              <div className="flex min-w-[16rem] flex-1 flex-col gap-2">
                <label htmlFor="recipe-link" className="text-base font-semibold">
                  Recipe link
                </label>
                <input
                  id="recipe-link"
                  type="url"
                  required
                  value={link}
                  onChange={(event) => setLink(event.target.value)}
                  placeholder="https://"
                  className="min-h-11 rounded-2xl border-2 border-input bg-background px-4 text-base"
                />
              </div>
              <Button type="submit" disabled={pending}>
                Import
              </Button>
            </form>
          ) : (
            <form
              className="mt-4 flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                void buildWrittenDraft();
              }}
            >
              <label className="flex flex-col gap-2 font-semibold" htmlFor="own-title">
                Name
                <input
                  id="own-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  className="min-h-11 rounded-2xl border-2 border-input bg-background px-4 font-normal"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <label className="flex flex-col gap-2 font-semibold" htmlFor="own-servings">
                  Servings
                  <input
                    id="own-servings"
                    inputMode="numeric"
                    value={servings}
                    onChange={(event) => setServings(event.target.value)}
                    className="min-h-11 w-24 rounded-2xl border-2 border-input bg-background px-4 font-normal"
                  />
                </label>
                <label className="flex flex-col gap-2 font-semibold" htmlFor="own-minutes">
                  Minutes
                  <input
                    id="own-minutes"
                    inputMode="numeric"
                    value={minutes}
                    onChange={(event) => setMinutes(event.target.value)}
                    className="min-h-11 w-24 rounded-2xl border-2 border-input bg-background px-4 font-normal"
                  />
                </label>
              </div>
              <fieldset>
                <legend className="font-semibold">Meals</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {MEALS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={meals.includes(item)}
                      onClick={() => toggleMeal(item)}
                      className={`min-h-11 rounded-full border-2 px-4 text-base capitalize ${meals.includes(item) ? "border-foreground bg-blush-deep" : "border-border bg-background"}`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="flex flex-col gap-2 font-semibold" htmlFor="own-ingredients">
                Ingredients (one per line)
                <textarea
                  id="own-ingredients"
                  value={ingredientText}
                  onChange={(event) => setIngredientText(event.target.value)}
                  rows={5}
                  className="rounded-2xl border-2 border-input bg-background px-4 py-3 font-normal"
                />
              </label>
              <label className="flex flex-col gap-2 font-semibold" htmlFor="own-steps">
                Steps (one per line, optional)
                <textarea
                  id="own-steps"
                  value={stepText}
                  onChange={(event) => setStepText(event.target.value)}
                  rows={3}
                  className="rounded-2xl border-2 border-input bg-background px-4 py-3 font-normal"
                />
              </label>
              <Button type="submit" disabled={pending}>
                Continue
              </Button>
            </form>
          )}
        </>
      ) : null}
      {draft && phase !== "input" ? (
        <div className="mt-4 min-w-0">
          <p className="text-lg font-semibold">{draft.title}</p>
          {draft.sourceUrl ? (
            <p className="mt-1 min-w-0 text-sm text-muted-foreground">
              From the web:{" "}
              <a href={draft.sourceUrl} className="break-all underline">
                {draft.sourceUrl}
              </a>
            </p>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">Written by you</p>
          )}
          <ul className="mt-3 list-disc space-y-1 pl-5 text-base">
            {draft.ingredients.map((item) => (
              <li key={item.display}>{item.display}</li>
            ))}
          </ul>
          {phase === "preview" ? (
            <>
              {draft.sourceUrl ? (
                <fieldset className="mt-4">
                  <legend className="font-semibold">Meals</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {MEALS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={meals.includes(item)}
                        onClick={() => toggleMeal(item)}
                        className={`min-h-11 rounded-full border-2 px-4 text-base capitalize ${meals.includes(item) ? "border-foreground bg-blush-deep" : "border-border bg-background"}`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ) : null}
              <p className="mt-4 text-base">Next we run the same safety check as Can I eat this on each ingredient.</p>
              {!draft.sourceUrl && nutrition ? (
                <ul className="mt-2 text-sm text-muted-foreground">
                  {NUTRIENT_TARGETS.map((nutrient) => {
                    const amount = nutrition[nutrient.id];
                    return (
                      <li key={nutrient.id}>
                        {nutrient.name}: {typeof amount === "number" ? `${amount} ${nutrient.unit}` : "—"}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              {!draft.sourceUrl && note ? <p className="mt-2 text-sm">{note}</p> : null}
              <div className="mt-4 flex flex-wrap gap-3">
                <Button disabled={pending} onClick={() => void runSafetyCheck()}>
                  Check ingredients
                </Button>
                <Button
                  variant="secondary"
                  disabled={pending}
                  onClick={() => {
                    setDraft(null);
                    setPhase("input");
                    setChecks(null);
                  }}
                >
                  Edit
                </Button>
              </div>
            </>
          ) : null}
          {phase === "safety" && checks ? (
            <>
              <div className="mt-6 space-y-4">
                {checks.map((item) => (
                  <ReviewedFoodCard key={item.name} item={item} />
                ))}
              </div>
              {suggestions.length > 0 ? (
                <div className="mt-4 rounded-2xl border border-border bg-muted p-4">
                  <p className="font-semibold">Suggested updates</p>
                  <p className="mt-1 text-sm">
                    Optional notes on ingredients already in this recipe. You can save without changing them.
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                    {suggestions.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-3">
                <Button disabled={pending || blocking.length > 0} onClick={() => void confirmSave()}>
                  {dayLabel ? `Save & use on ${dayLabel}` : "Save recipe"}
                </Button>
                <Button variant="secondary" disabled={pending} onClick={declineRecipe}>
                  Don&apos;t save
                </Button>
                <Button variant="secondary" disabled={pending} onClick={() => setPhase("preview")}>
                  Back
                </Button>
              </div>
            </>
          ) : null}
        </div>
      ) : null}
      {status ? (
        <p role="status" className="mt-3 text-base">
          {status}
        </p>
      ) : null}
    </div>
  );
}