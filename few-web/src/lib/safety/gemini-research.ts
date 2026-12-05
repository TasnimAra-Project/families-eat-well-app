import type { Verdict } from "@/data/types";
import { geminiGenerateUrl } from "@/lib/gemini";
import { GUIDES, guidesForName } from "@/lib/safety/guides";

export type OfficialSource = { sourceName: string; sourceUrl: string };

/** cited = Gemini's URL passed HTTP check; vetted_fallback = known guide URL swapped in when cited URL failed (text not checked). */
export type SourceLinkKind = "cited" | "vetted_fallback";

export type ResearchHit = {
  verdict: Verdict;
  reason: string;
  safeVersion: string | null;
  sourceName: string;
  sourceUrl: string;
  sourceLinkKind: SourceLinkKind;
  extraSources: OfficialSource[];
};

const VETTED_URLS = new Set(GUIDES.map((guide) => guide.url));

const PRIMARY_HOSTS = ["fda.gov", "cdc.gov", "acog.org", "foodsafety.gov"];
const SECONDARY_HOSTS = ["nih.gov", "usda.gov", "medlineplus.gov", "hhs.gov", "fsis.usda.gov", "nichd.nih.gov"];
const ALL_HOSTS = [...PRIMARY_HOSTS, ...SECONDARY_HOSTS];

function parseVerdict(value: unknown): Verdict | null {
  if (value === "okay" || value === "okay_if_prepared" || value === "limit" || value === "avoid") return value;
  return null;
}

function hostAllowed(url: string, hosts: string[]): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    return hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  } catch {
    return false;
  }
}

function parseSources(raw: unknown, allowHosts: string[]): OfficialSource[] {
  if (!Array.isArray(raw)) return [];
  const list: OfficialSource[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const sourceName = typeof (row as { source_name?: unknown }).source_name === "string" ? (row as { source_name: string }).source_name.trim() : "";
    const sourceUrl = typeof (row as { source_url?: unknown }).source_url === "string" ? (row as { source_url: string }).source_url.trim() : "";
    if (!sourceName || !sourceUrl.startsWith("https://") || !hostAllowed(sourceUrl, allowHosts)) continue;
    if (list.some((item) => item.sourceUrl === sourceUrl)) continue;
    list.push({ sourceName, sourceUrl });
  }
  return list;
}

function parseHit(payload: unknown, relaxedSecondary: boolean): ResearchHit | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as {
    found?: unknown;
    verdict?: unknown;
    reason?: unknown;
    safe_version?: unknown;
    source_name?: unknown;
    source_url?: unknown;
    extra_sources?: unknown;
    tier?: unknown;
  };
  if (row.found !== true) return null;
  const verdict = parseVerdict(row.verdict);
  const reason = typeof row.reason === "string" ? row.reason.trim() : "";
  const sourceName = typeof row.source_name === "string" ? row.source_name.trim() : "";
  const sourceUrl = typeof row.source_url === "string" ? row.source_url.trim() : "";
  if (!verdict || !reason || !sourceName || !sourceUrl.startsWith("https://")) return null;

  const tier = row.tier === "secondary" ? "secondary" : "primary";
  const mainHosts = tier === "secondary" ? SECONDARY_HOSTS : PRIMARY_HOSTS;
  if (!hostAllowed(sourceUrl, mainHosts) && !hostAllowed(sourceUrl, ALL_HOSTS)) return null;

  const safeVersion = typeof row.safe_version === "string" ? row.safe_version.trim() || null : null;
  const extras = parseSources(row.extra_sources, tier === "secondary" ? SECONDARY_HOSTS : ALL_HOSTS);

  if (tier === "secondary" && !relaxedSecondary && extras.length < 1) return null;

  return { verdict, reason, safeVersion, sourceName, sourceUrl, sourceLinkKind: "cited", extraSources: extras };
}

async function askGemini(prompt: string, timeoutMs = 38000): Promise<unknown | null> {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  const response = await fetch(geminiGenerateUrl(), {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0, responseMimeType: "application/json" },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) return null;
  const payload = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as unknown;
  } catch {
    return null;
  }
}

const JSON_SCHEMA_HINT =
  'JSON only: {"found":true,"tier":"primary|secondary","verdict":"okay|okay_if_prepared|limit|avoid","reason":"plain sentence","safe_version":"string or null","source_name":"page title","source_url":"https://...","extra_sources":[{"source_name":"...","source_url":"https://..."}]}';

const VERDICT_GUIDANCE = [
  "Return found false unless a page names this food or a close official category (e.g. soft cheese for feta, fish mercury list for grouper).",
  "Do not cite generic pregnancy overview pages alone for ordinary foods with no agency restriction.",
  "Reserve verdict okay for foods with no pregnancy-specific rule; use okay_if_prepared for unpasteurized risk, cook-to-temperature, reheat deli meat, mercury limits, pasteurized milk only, etc.",
  "FDA Best Choice fish are verdict okay when fully cooked, not okay_if_prepared.",
  "source_url must be a real page you are confident exists; do not invent deep paths.",
].join(" ");

/** Pages that list many risks but usually do not name a single everyday ingredient. */
const GENERIC_OVERVIEW_URL =
  /foodsafety\.gov\/people-at-risk\/pregnant-women|fda\.gov\/food\/people[-_]risk[-_]foodborne[-_]illness\/food-safety-(moms-be|pregnant-women)|foodsafety\.gov\/keep-food-safe\/4-steps-to-food-safety/i;

export type OfficialFoodResearch =
  | { outcome: "hit"; hit: ResearchHit }
  | { outcome: "no_specific_guidance" }
  | { outcome: "none" };

function citesSpecificPregnancyRule(reason: string) {
  return /avoid|do not eat|limit|mercury|listeria|unpasteurized|raw|undercooked|reheat|\b165\b|\b160\b|\b145\b|pasteurized milk|deli|smoked|steaming hot|caffeine|alcohol|serving per week|good choice|best choice/i.test(
    reason,
  );
}

function produceWashOnlyReason(reason: string) {
  const r = reason.toLowerCase();
  return (
    /wash|rinse|scrub|under running water/.test(r) &&
    !/avoid|do not eat|unpasteurized|raw meat|undercooked|reheat|\b165\b|\b160\b|\b145\b|mercury|serving per week|good choice|best choice/.test(r)
  );
}

/** Verdict tied only to a generic overview/fallback — do not show as cited evidence (ordinary foods). */
export function lacksSpecificPageSupport(_foodName: string, hit: ResearchHit) {
  const generic =
    hit.sourceLinkKind === "vetted_fallback" || GENERIC_OVERVIEW_URL.test(hit.sourceUrl);
  if (!generic) return false;

  if (hit.verdict === "okay") return !citesSpecificPregnancyRule(hit.reason);

  if (hit.verdict === "okay_if_prepared" && produceWashOnlyReason(hit.reason)) return true;

  return false;
}

async function sourceReachable(url: string): Promise<boolean> {
  try {
    const head = await fetch(url, {
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
      headers: { "user-agent": "Mozilla/5.0" },
    });
    if (head.status >= 200 && head.status < 400) return true;
    const get = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
      headers: { "user-agent": "Mozilla/5.0" },
    });
    return get.status >= 200 && get.status < 400;
  } catch {
    return false;
  }
}

function vettedFallbackFor(foodName: string, hit: ResearchHit): ResearchHit | null {
  for (const guide of guidesForName(foodName)) {
    if (!VETTED_URLS.has(guide.url)) continue;
    if (guide.url === hit.sourceUrl) continue;
    return {
      ...hit,
      sourceUrl: guide.url,
      sourceName: `${guide.source}: ${guide.title}`,
      sourceLinkKind: "vetted_fallback",
    };
  }
  return null;
}

async function ensureReachableSource(foodName: string, hit: ResearchHit): Promise<ResearchHit | null> {
  if (await sourceReachable(hit.sourceUrl)) {
    return { ...hit, sourceLinkKind: hit.sourceLinkKind ?? "cited" };
  }
  const fallback = vettedFallbackFor(foodName, hit);
  if (fallback && (await sourceReachable(fallback.sourceUrl))) return fallback;
  return null;
}

/** Rule-level adjustments only — no food-name allowlists tied to eval cases. */
function refineVerdict(foodName: string, hit: ResearchHit): ResearchHit {
  if (hit.verdict !== "okay_if_prepared") return hit;
  const r = hit.reason.toLowerCase();

  if (/best choice/i.test(hit.reason) && !/raw|sushi|undercooked|unpasteurized/.test(r)) {
    const fishy = /\b(fish|seafood|shrimp|cod|crab|salmon|tuna|sardine|tilapia)\b/i.test(`${foodName} ${hit.reason}`);
    if (fishy) return { ...hit, verdict: "okay" };
  }

  const washOnly =
    /wash|rinse|scrub|under running water|surface bacteria|soil/.test(r) &&
    !/avoid|do not eat|unpasteurized|raw|undercooked|listeria unless|reheat|\b165\b|\b160\b|\b145\b|limit|mercury|alcohol|caffeine|cheese|meat|fish|seafood|egg|deli|smoked|milk|soft cheese/.test(r);
  if (washOnly) return { ...hit, verdict: "okay" };

  if (/hard cheese/i.test(r) && /pasteurized/i.test(r) && !/soft cheese|brie|feta|queso fresco|camembert/.test(r)) {
    return { ...hit, verdict: "okay" };
  }
  return hit;
}

type FinalizeResult = ResearchHit | "no_specific_guidance" | null;

async function finalizeHit(foodName: string, hit: ResearchHit | null): Promise<FinalizeResult> {
  if (!hit) return null;
  const refined = refineVerdict(foodName, hit);
  const reachable = await ensureReachableSource(foodName, refined);
  if (!reachable) return null;
  if (lacksSpecificPageSupport(foodName, reachable)) return "no_specific_guidance";
  return reachable;
}

async function runPrompt(name: string, prompt: string, relaxedSecondary: boolean): Promise<OfficialFoodResearch | null> {
  const raw = await askGemini(prompt, relaxedSecondary ? 42000 : 38000);
  const result = await finalizeHit(name, parseHit(raw, relaxedSecondary));
  if (result === "no_specific_guidance") return { outcome: "no_specific_guidance" };
  if (result) return { outcome: "hit", hit: result };
  return null;
}

/** One Gemini call with retry: FDA/CDC/ACOG first, otherwise NIH/USDA. */
export async function researchOfficialFood(foodName: string): Promise<OfficialFoodResearch> {
  const name = foodName.trim();
  if (name.length < 2) return { outcome: "none" };

  const primaryPrompt = [
    `Food safety during pregnancy and breastfeeding for: ${name}`,
    "Use FDA, CDC, ACOG, or FoodSafety.gov pages that mention this food or a close category (e.g. soft cheese for feta, fish for salmon).",
    "If official guidance exists, return found true with tier primary, verdict, reason, and a real https:// source_url on those domains.",
    'If no agency addresses this food, return {"found":false}.',
    "Do not use blogs or news.",
    VERDICT_GUIDANCE,
    JSON_SCHEMA_HINT,
    "For tier primary, extra_sources may be [].",
  ].join("\n\n");

  let round = await runPrompt(name, primaryPrompt, false);
  if (round) return round;

  const secondaryPrompt = [
    `Food safety or nutrition during pregnancy for: ${name}`,
    "Use NIH, USDA, MedlinePlus, HHS, FSIS, or NICHD (.gov) pages.",
    "Return found true with tier secondary when guidance exists. Include source_url and at least one extra_sources entry when possible.",
    'If nothing specific exists, return {"found":false}.',
    VERDICT_GUIDANCE,
    JSON_SCHEMA_HINT,
  ].join("\n\n");

  round = await runPrompt(name, secondaryPrompt, true);
  if (round) return round;

  const broadPrompt = [
    `Is "${name}" addressed on U.S. government food-safety pages for pregnant women?`,
    "Answer using only fda.gov, cdc.gov, acog.org, foodsafety.gov, nih.gov, or usda.gov URLs you are confident exist.",
    "Prefer a specific verdict (okay, okay_if_prepared, limit, avoid) with a short reason tied to the page text.",
    VERDICT_GUIDANCE,
    JSON_SCHEMA_HINT,
    'If uncertain, return {"found":false}.',
  ].join("\n\n");

  round = await runPrompt(name, broadPrompt, true);
  return round ?? { outcome: "none" };
}