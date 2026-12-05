"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PlanDayOverlay } from "@/components/plan/PlanDayOverlay";
import { PlanNutrientCoverage } from "@/components/plan/PlanNutrientCoverage";
import { Button } from "@/components/ui/Button";
import type { Food, Recipe } from "@/data/types";
import {
  dateKey,
  formatWeekRange,
  mealShortLabel,
  scopeDates,
  shiftWeekStart,
  weekStartKey,
  type CalendarSlot,
} from "@/lib/plan/calendar";
import { PLAN_MEALS, type PlanMeal } from "@/lib/plan/fill";
import { loadCalendarSlots, saveCalendarMeal, saveTemplate, type PlanTemplate } from "@/lib/plan/store";
import type { OwnNutrition } from "@/lib/recipes/own";
import type { Profile } from "@/lib/profile/types";
import { costPerServing, formatMoney } from "@/lib/format";

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function parseWeekParam(value: string | null): string {
  const today = dateKey(new Date());
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return weekStartKey(today);
  return weekStartKey(value);
}

function slotsForWeek(slots: CalendarSlot[], dates: string[]) {
  const keys = new Set(dates);
  return slots.filter((slot) => keys.has(slot.date));
}

function templateToCalendarWeek(template: PlanTemplate, dates: string[]): CalendarSlot[] {
  return dates.flatMap((date, dayIndex) =>
    PLAN_MEALS.map((meal) => {
      const fromTemplate = template.slots.find((slot) => slot.day === dayIndex && slot.meal === meal);
      return { date, meal, recipeSlug: fromTemplate?.recipeSlug ?? null };
    }),
  );
}

export function WeekPlanner({
  recipes,
  foods,
  profile,
  initialSlots,
  initialTemplates,
  initialNutrition,
  templateToApply,
}: {
  recipes: Recipe[];
  foods: Food[];
  profile: Profile | null;
  initialSlots: CalendarSlot[];
  initialTemplates: PlanTemplate[];
  initialNutrition: Record<string, OwnNutrition>;
  templateToApply: string | null;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [weekStart, setWeekStart] = useState(() => parseWeekParam(searchParams.get("week")));
  const [library, setLibrary] = useState(recipes);
  const [ownNutrition, setOwnNutrition] = useState(initialNutrition);
  const [slots, setSlots] = useState(initialSlots);
  const [templates, setTemplates] = useState(initialTemplates);
  const [status, setStatus] = useState<string | null>(null);
  const [openDate, setOpenDate] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");

  const weekDates = useMemo(() => scopeDates(weekStart, "week"), [weekStart]);
  const from = weekDates[0];
  const to = weekDates[6];
  const bySlug = useMemo(() => new Map(library.map((recipe) => [recipe.slug, recipe])), [library]);
  const weekSlots = useMemo(() => slotsForWeek(slots, weekDates), [slots, weekDates]);
  const todayKey = dateKey(new Date());
  const nutrientAnchor = openDate ?? weekDates[0];

  useEffect(() => {
    setWeekStart(parseWeekParam(searchParams.get("week")));
  }, [searchParams]);

  useEffect(() => {
    if (!templateToApply) return;
    const template = initialTemplates.find((item) => item.id === templateToApply);
    if (!template) return;
    const dates = scopeDates(weekStart, "week");
    const next = templateToCalendarWeek(template, dates);
    const timer = setTimeout(() => {
      void applyWeek(next, `Using ${template.name}.`);
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateToApply]);

  useEffect(() => {
    let active = true;
    void loadCalendarSlots(from, to)
      .then((loaded) => {
        if (!active) return;
        setSlots((current) => {
          const keep = current.filter((slot) => slot.date < from || slot.date > to);
          return [...keep, ...loaded];
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setStatus(error instanceof Error ? error.message : "Could not load this week.");
      });
    return () => {
      active = false;
    };
  }, [from, to]);

  function goWeek(nextStart: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("view");
    params.set("week", nextStart);
    router.replace(`/plan?${params.toString()}`, { scroll: false });
    setWeekStart(nextStart);
    setOpenDate(null);
  }

  async function persist(date: string, meal: PlanMeal, slug: string | null, message: string) {
    setSlots((current) => {
      const rest = current.filter((item) => !(item.date === date && item.meal === meal));
      return [...rest, { date, meal, recipeSlug: slug }];
    });
    setStatus(message);
    try {
      await saveCalendarMeal(date, meal, slug);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "That meal was not saved.");
    }
  }

  async function applyWeek(patches: CalendarSlot[], message: string) {
    setSlots((current) => {
      const keys = new Set(patches.map((p) => `${p.date}|${p.meal}`));
      const rest = current.filter((slot) => !keys.has(`${slot.date}|${slot.meal}`));
      return [...rest, ...patches];
    });
    setStatus(message);
    try {
      await Promise.all(
        patches.map((slot) => (slot.recipeSlug ? saveCalendarMeal(slot.date, slot.meal, slot.recipeSlug) : saveCalendarMeal(slot.date, slot.meal, null))),
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The week was not saved.");
    }
  }

  function slotOnDate(date: string, meal: PlanMeal): CalendarSlot {
    return slots.find((item) => item.date === date && item.meal === meal) ?? { date, meal, recipeSlug: null };
  }

  let weekCost = 0;
  let weekMinutes = 0;
  let costApprox = false;
  for (const slot of weekSlots) {
    const recipe = slot.recipeSlug ? bySlug.get(slot.recipeSlug) : undefined;
    if (!recipe) continue;
    weekCost += costPerServing(recipe.total_cost, recipe.servings);
    weekMinutes += recipe.total_min;
    if (recipe.cost_is_approximate) costApprox = true;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => goWeek(shiftWeekStart(weekStart, -1))}>
            Previous
          </Button>
          <h2 className="font-display text-2xl font-bold">Week of {formatWeekRange(weekStart)}</h2>
          <Button variant="secondary" onClick={() => goWeek(shiftWeekStart(weekStart, 1))}>
            Next
          </Button>
        </div>
        <Button variant="quiet" onClick={() => goWeek(weekStartKey(todayKey))}>
          This week
        </Button>
      </div>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const name = templateName.trim();
            if (!name) return;
            const asPlanSlots = weekDates.flatMap((date, dayIndex) =>
              PLAN_MEALS.map((meal) => {
                const slot = slotOnDate(date, meal);
                return { day: dayIndex, meal, recipeSlug: slot.recipeSlug };
              }),
            );
            void saveTemplate(name, asPlanSlots)
              .then((saved) => {
                setTemplates([saved, ...templates]);
                setTemplateName("");
                setStatus(`Saved ${saved.name}.`);
              })
              .catch((error: unknown) => setStatus(error instanceof Error ? error.message : "The template was not saved."));
          }}
        >
          <label className="flex flex-col gap-2 text-base font-semibold" htmlFor="week-template-name">
            Save this week
            <input
              id="week-template-name"
              value={templateName}
              onChange={(event) => setTemplateName(event.target.value)}
              className="min-h-11 rounded-2xl border-2 border-rose bg-white px-4 font-normal"
            />
          </label>
          <Button type="submit">Save</Button>
        </form>
        {templates.length > 0 ? (
          <label className="flex min-w-[16rem] flex-col gap-2 text-base font-semibold" htmlFor="saved-week">
            Saved weeks
            <select
              id="saved-week"
              defaultValue=""
              onChange={(event) => {
                const id = event.target.value;
                if (!id) return;
                const template = templates.find((item) => item.id === id);
                if (template) void applyWeek(templateToCalendarWeek(template, weekDates), `Using ${template.name}.`);
                event.target.value = "";
              }}
              className="min-h-11 rounded-2xl border-2 border-rose bg-white px-4 font-normal"
            >
              <option value="">Apply a saved week</option>
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <p className="rounded-2xl border-2 border-ink bg-white px-5 py-3 font-display text-2xl font-bold">
            {formatMoney(weekCost, costApprox)}
          </p>
          <p className="rounded-2xl border-2 border-ink bg-blush-deep px-5 py-3 font-display text-2xl font-bold">{weekMinutes} min</p>
        </div>
      </div>
      {status ? (
        <p role="status" className="mt-3 text-base">
          {status}
        </p>
      ) : null}
      <div className="mt-4 overflow-x-auto rounded-[24px] border-2 border-rose bg-white">
          <table className="w-full min-w-[48rem] table-fixed border-collapse text-left">
            <caption className="sr-only">Week planner</caption>
            <thead>
              <tr className="bg-blush-deep">
                <th className="w-28 px-3 py-3" scope="col">
                  <span className="sr-only">Meal</span>
                </th>
                {weekDates.map((date, index) => {
                  const isToday = date === todayKey;
                  return (
                    <th key={date} className="border-l border-rose px-2 py-3 text-center" scope="col">
                      <span className={`block text-sm font-bold ${isToday ? "text-ink" : ""}`}>{SHORT_DAYS[index]}</span>
                      <span className="block text-xs font-normal">{parseDateLabel(date)}</span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {PLAN_MEALS.map((meal) => (
                <tr key={meal} className="border-t-2 border-rose">
                  <th className="bg-blush px-3 py-3 text-sm font-semibold capitalize" scope="row">
                    {mealShortLabel(meal)}
                  </th>
                  {weekDates.map((date) => {
                    const slot = slotOnDate(date, meal);
                    const title = slot.recipeSlug ? (bySlug.get(slot.recipeSlug)?.title ?? "Recipe") : null;
                    return (
                      <td key={`${date}-${meal}`} className="border-l border-rose p-2 align-top">
                        <button
                          type="button"
                          onClick={() => setOpenDate(date)}
                          className={`block min-h-20 w-full whitespace-normal break-words rounded-xl border-2 px-2 py-2 text-left text-xs leading-snug ${
                            openDate === date ? "border-ink bg-blush-deep" : title ? "border-rose bg-white" : "border-dashed border-rose bg-blush"
                          }`}
                        >
                          {title ?? "Choose"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
      </div>
      {openDate ? (
        <PlanDayOverlay
          date={openDate}
          slots={slots}
          recipes={recipes}
          foods={foods}
          library={library}
          setLibrary={setLibrary}
          ownNutrition={ownNutrition}
          setOwnNutrition={setOwnNutrition}
          lifeStage={profile?.lifeStage ?? null}
          onClose={() => setOpenDate(null)}
          onPersist={(date, meal, slug, message) => void persist(date, meal, slug, message)}
        />
      ) : null}
      <PlanNutrientCoverage
        key={openDate ?? weekStart}
        anchorDate={nutrientAnchor}
        slots={slots}
        lifeStage={profile?.lifeStage ?? null}
        ownNutrition={ownNutrition}
        defaultScope={openDate ? "day" : "week"}
      />
    </div>
  );
}

function parseDateLabel(key: string): string {
  const d = new Date(`${key}T12:00:00`);
  return d.toLocaleDateString(undefined, { month: "numeric", day: "numeric" });
}