"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PlanDayOverlay } from "@/components/plan/PlanDayOverlay";
import { PlanNutrientCoverage } from "@/components/plan/PlanNutrientCoverage";
import { Button } from "@/components/ui/Button";
import type { Food, Recipe } from "@/data/types";
import {
  dateKey,
  gridDateSpan,
  mealShortLabel,
  monthGrid,
  monthLabel,
  type CalendarSlot,
} from "@/lib/plan/calendar";
import { PLAN_MEALS, type PlanMeal } from "@/lib/plan/fill";
import { loadCalendarSlots, saveCalendarMeal } from "@/lib/plan/store";
import type { OwnNutrition } from "@/lib/recipes/own";
import type { Profile } from "@/lib/profile/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function parseMonthParam(value: string | null): { year: number; month: number } {
  const now = new Date();
  if (!value || !/^\d{4}-\d{2}$/.test(value)) {
    return { year: now.getFullYear(), month: now.getMonth() };
  }
  const [y, m] = value.split("-").map(Number);
  return { year: y, month: (m ?? 1) - 1 };
}

function monthParam(year: number, month: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function slotsForMonth(slots: CalendarSlot[], cells: ReturnType<typeof monthGrid>) {
  const keys = new Set(cells.map((cell) => cell.key));
  return slots.filter((slot) => keys.has(slot.date));
}

export function MonthPlanner({
  recipes,
  foods,
  profile,
  initialSlots,
  initialNutrition,
  initialYear,
  initialMonth,
}: {
  recipes: Recipe[];
  foods: Food[];
  profile: Profile | null;
  initialSlots: CalendarSlot[];
  initialNutrition: Record<string, OwnNutrition>;
  initialYear: number;
  initialMonth: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [year, setYear] = useState(initialYear);
  const [month, setMonth] = useState(initialMonth);
  const [library, setLibrary] = useState(recipes);
  const [ownNutrition, setOwnNutrition] = useState(initialNutrition);
  const [slots, setSlots] = useState(initialSlots);
  const [status, setStatus] = useState<string | null>(null);
  const [openDate, setOpenDate] = useState<string | null>(null);

  const cells = useMemo(() => monthGrid(year, month), [year, month]);
  const { from, to } = useMemo(() => gridDateSpan(cells), [cells]);
  const bySlug = useMemo(() => new Map(library.map((recipe) => [recipe.slug, recipe])), [library]);
  const todayKey = dateKey(new Date());
  const monthAnchor =
    openDate ??
    (cells.some((cell) => cell.key === todayKey) ? todayKey : cells.find((cell) => cell.inMonth)?.key ?? todayKey);

  useEffect(() => {
    const parsed = parseMonthParam(searchParams.get("month"));
    setYear(parsed.year);
    setMonth(parsed.month);
  }, [searchParams]);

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
        setStatus(error instanceof Error ? error.message : "Could not load this month.");
      });
    return () => {
      active = false;
    };
  }, [from, to]);

  function goMonth(nextYear: number, nextMonth: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", "month");
    params.set("month", monthParam(nextYear, nextMonth));
    router.replace(`/plan?${params.toString()}`, { scroll: false });
    setYear(nextYear);
    setMonth(nextMonth);
    setOpenDate(null);
  }

  function slotOnDate(date: string, meal: PlanMeal): CalendarSlot {
    return slots.find((item) => item.date === date && item.meal === meal) ?? { date, meal, recipeSlug: null };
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

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => goMonth(month === 0 ? year - 1 : year, month === 0 ? 11 : month - 1)}>
            Previous
          </Button>
          <h2 className="font-display text-2xl font-bold">{monthLabel(year, month)}</h2>
          <Button variant="secondary" onClick={() => goMonth(month === 11 ? year + 1 : year, month === 11 ? 0 : month + 1)}>
            Next
          </Button>
        </div>
        <Button variant="quiet" onClick={() => goMonth(new Date().getFullYear(), new Date().getMonth())}>
          Today
        </Button>
      </div>
      {status ? (
        <p role="status" className="mt-3 text-base">
          {status}
        </p>
      ) : null}
      <div className="mt-4 overflow-x-auto rounded-[24px] border-2 border-rose bg-white">
        <div className="min-w-[56rem]" role="grid" aria-label={`${monthLabel(year, month)} meal calendar`}>
          <div className="grid grid-cols-7 border-b-2 border-rose bg-blush-deep">
            {WEEKDAYS.map((day) => (
              <div key={day} className="border-l border-rose px-2 py-3 text-center text-sm font-bold first:border-l-0">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((cell) => {
              const isToday = cell.key === todayKey;
              const previewMeals = PLAN_MEALS.filter((meal) => meal !== "snack");
              return (
                <button
                  key={cell.key}
                  type="button"
                  role="gridcell"
                  onClick={() => setOpenDate(cell.key)}
                  className={`min-h-32 border-b border-l border-rose p-2 text-left align-top first:border-l-0 ${
                    cell.inMonth ? "bg-white" : "bg-blush text-ink/60"
                  } ${openDate === cell.key ? "ring-2 ring-inset ring-ink" : ""}`}
                >
                  <span
                    className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full text-sm font-bold ${
                      isToday ? "bg-ink text-white" : ""
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>
                  <ul className="mt-1 space-y-0.5 text-xs leading-snug">
                    {previewMeals.map((meal) => {
                      const slug = slotOnDate(cell.key, meal).recipeSlug;
                      const title = slug ? bySlug.get(slug)?.title : null;
                      if (!title) return null;
                      return (
                        <li key={meal} className="truncate">
                          <span className="font-semibold">{mealShortLabel(meal)}:</span> {title}
                        </li>
                      );
                    })}
                  </ul>
                </button>
              );
            })}
          </div>
        </div>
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
        anchorDate={monthAnchor}
        slots={slots}
        lifeStage={profile?.lifeStage ?? null}
        ownNutrition={ownNutrition}
        defaultScope="month"
      />
    </div>
  );
}