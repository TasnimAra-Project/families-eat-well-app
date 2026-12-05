"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { WeekPlanner } from "@/components/plan/WeekPlanner";
import { MonthPlanner } from "@/components/plan/MonthPlanner";
import type { Food, Recipe } from "@/data/types";
import type { CalendarSlot } from "@/lib/plan/calendar";
import type { PlanTemplate } from "@/lib/plan/store";
import type { OwnNutrition } from "@/lib/recipes/own";
import type { Profile } from "@/lib/profile/types";

export function PlanApp({
  recipes,
  foods,
  profile,
  initialCalendarSlots,
  initialTemplates,
  initialNutrition,
  templateToApply,
  initialYear,
  initialMonth,
}: {
  recipes: Recipe[];
  foods: Food[];
  profile: Profile | null;
  initialCalendarSlots: CalendarSlot[];
  initialTemplates: PlanTemplate[];
  initialNutrition: Record<string, OwnNutrition>;
  templateToApply: string | null;
  initialYear: number;
  initialMonth: number;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const view = searchParams.get("view") === "month" ? "month" : "week";

  function setView(next: "week" | "month") {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "month") {
      params.set("view", "month");
      if (!params.get("month")) {
        const now = new Date();
        params.set("month", `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`);
      }
    } else {
      params.delete("view");
    }
    const query = params.toString();
    router.replace(query ? `/plan?${query}` : "/plan", { scroll: false });
  }

  return (
    <div>
      <nav className="mt-4 inline-flex gap-1 rounded-2xl border-2 border-rose bg-white p-1" role="tablist" aria-label="Plan view">
        <button
          type="button"
          role="tab"
          aria-selected={view === "week"}
          onClick={() => setView("week")}
          className={`min-h-11 rounded-xl px-5 text-base font-semibold ${view === "week" ? "bg-blush-deep" : "hover:bg-blush"}`}
        >
          Week
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "month"}
          onClick={() => setView("month")}
          className={`min-h-11 rounded-xl px-5 text-base font-semibold ${view === "month" ? "bg-blush-deep" : "hover:bg-blush"}`}
        >
          Month
        </button>
      </nav>
      <div className="mt-6" role="tabpanel">
        {view === "week" ? (
          <WeekPlanner
            recipes={recipes}
            foods={foods}
            profile={profile}
            initialSlots={initialCalendarSlots}
            initialTemplates={initialTemplates}
            initialNutrition={initialNutrition}
            templateToApply={templateToApply}
          />
        ) : (
          <MonthPlanner
            recipes={recipes}
            foods={foods}
            profile={profile}
            initialSlots={initialCalendarSlots}
            initialNutrition={initialNutrition}
            initialYear={initialYear}
            initialMonth={initialMonth}
          />
        )}
      </div>
    </div>
  );
}