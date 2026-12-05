import { NUTRIENT_TARGETS, targetStageFor, type NutrientId } from "@/data/nutrient-targets";
import type { NutrientScope } from "@/lib/plan/nutrient-scope";

const PLANNED_HEADERS: Record<NutrientScope, string> = {
  day: "Planned this day",
  week: "Planned this week",
  month: "Planned this month",
};

const GOAL_HEADERS: Record<NutrientScope, string> = {
  day: "Goal for one day",
  week: "Goal for 7 days",
  month: "Goal for this month",
};

export function NutrientTable({
  lifeStage,
  totals,
  calculated,
  periodLabel = "Nutrients for this week",
  compareScope = "week",
  periodDays = 7,
}: {
  lifeStage: string | null;
  totals: Record<NutrientId, number> | null;
  calculated: boolean;
  periodLabel?: string;
  compareScope?: NutrientScope;
  periodDays?: number;
}) {
  const stage = targetStageFor(lifeStage);
  const plannedHeader = PLANNED_HEADERS[compareScope];
  const goalHeader = GOAL_HEADERS[compareScope];
  const days = compareScope === "day" ? 1 : periodDays;

  return (
    <section className="mt-8" aria-label="Nutrient coverage">
      <h2 className="font-display text-2xl font-bold">{periodLabel}</h2>
      <p className="mt-2 max-w-3xl text-base">
        Targets are for ages 19 to 50. NIH lists one pregnancy target, not a separate number for each trimester.{" "}
        {compareScope === "week"
          ? "Your plan total is compared to about 7 days of targets."
          : compareScope === "month"
            ? `Your plan total is compared to about ${days} days of targets for this month.`
            : "Your plan total is compared to one day of targets."}
      </p>
      <div className="mt-4 overflow-x-auto rounded-[20px] border-2 border-rose bg-white">
        <table className="w-full min-w-[640px] border-collapse text-left text-base">
          <thead className="bg-blush-deep">
            <tr>
              <th className="px-3 py-3 font-semibold">Nutrient</th>
              <th className="px-3 py-3 font-semibold">{plannedHeader}</th>
              <th className="px-3 py-3 font-semibold">{goalHeader}</th>
              <th className="px-3 py-3 font-semibold">Compare</th>
              <th className="px-3 py-3 font-semibold">Source</th>
            </tr>
          </thead>
          <tbody>
            {NUTRIENT_TARGETS.map((nutrient) => {
              const daily = nutrient.daily[stage];
              const periodTarget = daily && days > 0 ? Math.round(daily * days * 10) / 10 : null;
              const amount = totals?.[nutrient.id];
              let compare = "Add meals to compare";
              if (calculated && typeof amount === "number" && periodTarget) {
                const ratio = amount / periodTarget;
                if (ratio >= 0.95) compare = "On track";
                else if (ratio >= 0.7) compare = "A little low";
                else compare = "Below target";
              }
              return (
                <tr key={nutrient.id} className="border-t border-rose">
                  <th className="px-3 py-3 font-semibold" scope="row">
                    {nutrient.name}
                    <span className="mt-1 block text-sm font-normal">{nutrient.note}</span>
                  </th>
                  <td className="px-3 py-3">
                    {calculated && typeof amount === "number" ? `${amount} ${nutrient.unit}` : "Not calculated yet"}
                  </td>
                  <td className="px-3 py-3">
                    {periodTarget
                      ? compareScope === "day"
                        ? `${periodTarget} ${nutrient.unit} (1 day)`
                        : compareScope === "week"
                          ? `${periodTarget} ${nutrient.unit} (7 × daily)`
                          : `${periodTarget} ${nutrient.unit} (${days} days)`
                      : "Not set"}
                  </td>
                  <td className="px-3 py-3 font-semibold">{compare}</td>
                  <td className="px-3 py-3">
                    <a className="underline" href={nutrient.sourceUrl}>
                      {nutrient.sourceName}
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}