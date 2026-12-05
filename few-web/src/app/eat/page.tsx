import { Suspense } from "react";
import { connection } from "next/server";
import { EatChecker } from "@/components/eat/EatChecker";
import { BarcodeScan } from "@/components/eat/BarcodeScan";
import { EatFoodCheck } from "@/components/eat/EatFoodCheck";
import { PageIntro } from "@/components/site/PageIntro";
import { seedData } from "@/data";

function firstLink(value: string | undefined) {
  if (!value) return "";
  const found = value
    .split(/\s+/)
    .map((part) => part.trim())
    .find((part) => part.startsWith("http"));
  return found ?? "";
}

function initialFoodQuery(foodSlug: string | null, query: string | null): string {
  const typed = query?.trim() ?? "";
  if (typed) return typed;
  if (!foodSlug) return "";
  const food = seedData.foods.find((item) => item.slug === foodSlug);
  return food?.name ?? "";
}

async function EatGate({
  food,
  query,
  link,
}: {
  food: string | null;
  query: string | null;
  link: string;
}) {
  await connection();
  const initialQuery = initialFoodQuery(food, query);

  return (
    <main id="main">
      <PageIntro eyebrow="Food safety" title="Can I eat this?">
        Type a food and tap Check. We use our verified list first, then official FDA, CDC, and ACOG guidance when needed.
      </PageIntro>
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
        <EatFoodCheck foods={seedData.foods} recipes={seedData.recipes} initialQuery={initialQuery} />
        <EatChecker foods={seedData.foods} initialLink={link} />
        <BarcodeScan />
      </div>
    </main>
  );
}

export default function EatPage({
  searchParams,
}: {
  searchParams: Promise<{ food?: string; q?: string; url?: string; text?: string }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-background px-4 py-6">Loading</main>}>
      <EatFrame searchParams={searchParams} />
    </Suspense>
  );
}

async function EatFrame({
  searchParams,
}: {
  searchParams: Promise<{ food?: string; q?: string; url?: string; text?: string }>;
}) {
  const params = await searchParams;
  const url = typeof params.url === "string" ? params.url : "";
  const text = typeof params.text === "string" ? params.text : "";
  return (
    <EatGate
      food={typeof params.food === "string" ? params.food : null}
      query={typeof params.q === "string" ? params.q : null}
      link={url || firstLink(text)}
    />
  );
}