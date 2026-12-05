"use client";

import { useEffect, useMemo, useState } from "react";
import { NutrientTable } from "@/components/plan/NutrientTable";
import { nutritionForSlugs } from "@/app/plan/nutrition";
import { NUTRIENT_TARGETS, type NutrientId } from "@/data/nutrient-targets";
import { scopeDates, type CalendarSlot } from "@/lib/plan/calendar";
import type { OwnNutrition } from "@/lib/recipes/own";

import type { NutrientScope } from "@/lib/plan/nutrient-scope";

export type { NutrientScope } from "@/lib/plan/nutrient-scope";

const SCOPE_LABEL: Record<NutrientScope, { title: string; column: string }> = {
  day: { title: "Nutrients for this day", column: "This day" },
  week: { title: "Nutrients for this week", column: "This week" },
  month: { title: "Nutrients for this month", column: "This month" },
};

export function PlanNutrientCoverage({
  anchorDate,
  slots,
  lifeStage,
  ownNutrition,
  defaultScope,
}: {
  anchorDate: string;
  slots: CalendarSlot[];
  lifeStage: string | null;
  ownNutrition: Record<string, OwnNutrition>;
  defaultScope: NutrientScope;
}) {
  const [scope, setScope] = useState<NutrientScope>(defaultScope);
  const [dayFocus, setDayFocus] = useState(anchorDate);
  const [nutrients, setNutrients] = useState<Record<NutrientId, number> | null>(null);
  const [calculated, setCalculated] = useState(false);

  useEffect(() => {
    setDayFocus(anchorDate);
  }, [anchorDate]);

  const effectiveAnchor = scope === "day" ? dayFocus : anchorDate;

  const scopedSlots = useMemo(() => {
    const dates = new Set(scopeDates(effectiveAnchor, scope));
    return slots.filter((slot) => dates.has(slot.date) && slot.recipeSlug);
  }, [effectiveAnchor, scope, slots]);

  const planKey = scopedSlots.map((slot) => slot.recipeSlug ?? "").join("|");

  useEffect(() => {
    const filled = planKey.replace(/\|/g, "");
    if (!filled) {
      const timer = setTimeout(() => {
        setNutrients(null);
        setCalculated(false);
      }, 0);
      return () => clearTimeout(timer);
    }
    let active = true;
    const timer = setTimeout(() => {
      void nutritionForSlugs(scopedSlots.map((slot) => slot.recipeSlug ?? "")).then((result) => {
        if (!active) return;
        const next = { ...result.totals };
        let own = false;
        for (const slot of scopedSlots) {
          const extra = slot.recipeSlug ? ownNutrition[slot.recipeSlug] : undefined;
          if (!extra) continue;
          own = true;
          for (const nutrient of NUTRIENT_TARGETS) {
            const amount = extra[nutrient.id];
            if (typeof amount === "number") next[nutrient.id] += amount;
          }
        }
        for (const nutrient of NUTRIENT_TARGETS) next[nutrient.id] = Math.round(next[nutrient.id] * 10) / 10;
        setNutrients(next);
        setCalculated(result.calculated || own);
      });
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [ownNutrition, planKey, scopedSlots]);

  const labels = SCOPE_LABEL[scope];
  const weekDays = scopeDates(anchorDate, "week");
  const periodDays = scopeDates(effectiveAnchor, scope).length;

  return (
    <div className="mt-8">
      <fieldset className="mb-4">
        <legend className="font-semibold">Show nutrients for</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              ["day", "One day"],
              ["week", "This week"],
              ["month", "This month"],
            ] as const
          ).map(([id, label]) => (
            <label key={id} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-border bg-card px-4 font-semibold">
              <input type="radio" name="nutrient-scope" checked={scope === id} onChange={() => setScope(id)} />
              {label}
            </label>
          ))}
        </div>
        {scope === "day" ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {weekDays.map((date) => (
              <button
                key={date}
                type="button"
                onClick={() => setDayFocus(date)}
                className={`min-h-10 rounded-full border-2 px-3 text-sm font-semibold ${
                  dayFocus === date ? "border-foreground bg-blush-deep" : "border-border bg-card"
                }`}
              >
                {date.slice(5).replace("-", "/")}
              </button>
            ))}
          </div>
        ) : null}
      </fieldset>
      <NutrientTable
        lifeStage={lifeStage}
        totals={nutrients}
        calculated={calculated}
        periodLabel={labels.title}
        compareScope={scope}
        periodDays={periodDays}
      />
    </div>
  );
}