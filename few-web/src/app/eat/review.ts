"use server";

import { seedData } from "@/data";
import type { Food, Verdict } from "@/data/types";
import { matchFood } from "@/lib/safety/check";
import { GUIDES, guidesById, guidesForName, type OfficialGuide } from "@/lib/safety/guides";
import { readRecipeUrl } from "@/app/check/read-recipe";
import { geminiGenerateUrl } from "@/lib/gemini";
import { researchOfficialFood, type ResearchHit, type SourceLinkKind } from "@/lib/safety/gemini-research";

export type ReviewedFood = {
  name: string;
  verdict: Verdict | null;
  reason: string | null;
  safeVersion: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  /** When vetted_fallback, the link is from the app's guide list; the page text was not checked against the verdict. */
  sourceLinkKind?: SourceLinkKind | null;
  extraSources: { sourceName: string; sourceUrl: string }[];
  guides: OfficialGuide[];
};

type ModelPick = {
  food_slug?: unknown;
  guide_ids?: unknown;
};

function verified(food: Food | null | undefined) {
  return food && food.verdict !== "unknown" ? food : null;
}

function fromFood(name: string, food: Food): ReviewedFood {
  return {
    name,
    verdict: food.verdict,
    reason: food.reason,
    safeVersion: food.safe_version,
    sourceName: food.source_name,
    sourceUrl: food.source_url,
    sourceLinkKind: food.source_url ? "cited" : null,
    extraSources: [],
    guides: [],
  };
}

function fromResearchHit(name: string, hit: ResearchHit): ReviewedFood {
  return {
    name,
    verdict: hit.verdict,
    reason: hit.reason,
    safeVersion: hit.safeVersion,
    sourceName: hit.sourceName,
    sourceUrl: hit.sourceUrl,
    sourceLinkKind: hit.sourceLinkKind,
    extraSources: hit.extraSources,
    guides: [],
  };
}

function fromNoSpecificGuidance(name: string): ReviewedFood {
  return {
    name,
    verdict: null,
    reason: "No specific U.S. pregnancy or breastfeeding guidance names this food. You can still use general food-safety pages below.",
    safeVersion: null,
    sourceName: null,
    sourceUrl: null,
    sourceLinkKind: null,
    extraSources: [],
    guides: guidesForName(name),
  };
}

function fromGuides(name: string, guides: OfficialGuide[]): ReviewedFood {
  return {
    name,
    verdict: null,
    reason: null,
    safeVersion: null,
    sourceName: null,
    sourceUrl: null,
    sourceLinkKind: null,
    extraSources: [],
    guides: guides.length > 0 ? guides : guidesForName(name),
  };
}

async function researchWithGemini(name: string): Promise<ReviewedFood> {
  try {
    const result = await researchOfficialFood(name);
    if (result.outcome === "hit") return fromResearchHit(name, result.hit);
    if (result.outcome === "no_specific_guidance") return fromNoSpecificGuidance(name);
  } catch {
  }
  return fromGuides(name, guidesForName(name));
}

function catalog() {
  return seedData.foods
    .filter((food) => food.verdict !== "unknown")
    .map((food) => `${food.slug} | ${food.name} | ${food.aliases.join(", ")}`)
    .join("\n");
}

async function askGemini(names: string[]) {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  const prompt = [
    "Match each food name to a verified food, or choose official pages. Do not say if a food is safe, unsafe, okay, or limited.",
    "Verified foods, one per line, as slug | name | aliases:",
    catalog(),
    "Official page ids:",
    GUIDES.map((guide) => `${guide.id}: ${guide.source}, ${guide.title}`).join("\n"),
    "Return JSON only: {\"items\":[{\"food_slug\":string|null,\"guide_ids\":string[]}]}",
    "Use the same order as the names. food_slug must be a slug from the list, or null.",
    "If food_slug is set, guide_ids must be []. If food_slug is null, choose 1 or 2 page ids from the list.",
    "Names:",
    JSON.stringify(names),
  ].join("\n\n");

  const response = await fetch(geminiGenerateUrl(), {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0, responseMimeType: "application/json" },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  const parsed = JSON.parse(text.slice(start, end + 1)) as { items?: ModelPick[] };
  return Array.isArray(parsed.items) ? parsed.items : null;
}

async function mapConcurrent<T, R>(items: T[], limit: number, worker: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      out[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return out;
}

export async function reviewFoods(names: string[]): Promise<ReviewedFood[]> {
  const cleaned = names.map((name) => name.trim()).filter(Boolean).slice(0, 40);
  const local = cleaned.map((name) => verified(matchFood(seedData.foods, name)));
  const needsGemini = local.some((food) => !food);
  let picks: ModelPick[] | null = null;
  if (needsGemini && cleaned.length > 1) {
    try {
      picks = await askGemini(cleaned);
    } catch {
      picks = null;
    }
  }

  const pendingGemini: { index: number; name: string }[] = [];
  const results: (ReviewedFood | null)[] = new Array(cleaned.length).fill(null);

  for (let index = 0; index < cleaned.length; index += 1) {
    const name = cleaned[index];
    const known = local[index];
    if (known) {
      results[index] = fromFood(name, known);
      continue;
    }
    const pick = picks?.[index];
    const slug = typeof pick?.food_slug === "string" ? pick.food_slug : "";
    const matched = verified(seedData.foods.find((food) => food.slug === slug));
    const byIngredient = matchFood(seedData.foods, name);
    if (matched && byIngredient?.slug === matched.slug) {
      results[index] = fromFood(name, matched);
      continue;
    }
    const key = process.env.GEMINI_API_KEY?.trim();
    if (key) {
      pendingGemini.push({ index, name });
      continue;
    }
    const ids = Array.isArray(pick?.guide_ids) ? pick.guide_ids.filter((id): id is string => typeof id === "string") : [];
    const chosen = guidesById(ids);
    results[index] = fromGuides(name, chosen.length > 0 ? chosen : guidesForName(name));
  }

  if (pendingGemini.length > 0) {
    const researched = await mapConcurrent(pendingGemini, 3, async (job) => ({
      index: job.index,
      item: await researchWithGemini(job.name),
    }));
    for (const row of researched) results[row.index] = row.item;
  }

  return results.map((item, index) => item ?? fromGuides(cleaned[index], guidesForName(cleaned[index])));
}

export async function reviewRecipePage(raw: string): Promise<{ error: string } | { title: string; sourceName: string; sourceUrl: string; items: ReviewedFood[] }> {
  const result = await readRecipeUrl(raw);
  if ("error" in result) return result;
  const items = await reviewFoods(result.recipe.ingredients);
  return {
    title: result.recipe.title,
    sourceName: result.recipe.sourceName,
    sourceUrl: result.recipe.sourceUrl,
    items,
  };
}
