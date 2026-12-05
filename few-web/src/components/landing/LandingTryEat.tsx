"use client";

import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ReviewedFoodCard } from "@/components/eat/ReviewedFoodCard";
import { reviewFoods } from "@/app/eat/review";

const EXAMPLES = ["feta", "sushi", "coffee", "deli turkey"];

export function LandingTryEat() {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [result, setResult] = useState<Awaited<ReturnType<typeof reviewFoods>>[number] | null>(null);
  const inputId = useId();
  const hintId = useId();

  async function check(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setBusy(true);
    setStatus("Checking the verified list, then FDA, CDC, and ACOG guidance.");
    setResult(null);
    try {
      const [item] = await reviewFoods([trimmed]);
      setResult(item ?? null);
      setStatus(
        item?.verdict && item.verdict !== "unknown"
          ? null
          : "No clear answer yet. Use the official links below or ask your doctor or midwife.",
      );
    } catch {
      setStatus("The check did not finish. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void check(value);
  }

  return (
    <div className="rounded-[2rem] border-2 border-rose bg-white p-5 shadow-sm sm:p-8">
      <form onSubmit={onSubmit} role="search" aria-label="Can I eat this?">
        <label htmlFor={inputId} className="block font-display text-xl font-bold sm:text-2xl">
          Type any food
        </label>
        <p id={hintId} className="mt-1 text-base text-ink/75">
          For example a cheese, a fish, a drink or a lunch meat.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            id={inputId}
            aria-describedby={hintId}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="e.g. smoked salmon"
            autoComplete="off"
            className="h-14 min-h-11 w-full flex-1 rounded-full border-2 border-rose bg-white px-4 text-lg"
          />
          <Button type="submit" className="h-14 bg-saffron" disabled={busy}>
            {busy ? "Checking" : "Check"}
          </Button>
        </div>
      </form>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold text-ink/70">Try:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            disabled={busy}
            className="inline-flex min-h-11 items-center rounded-full border-2 border-rose bg-blush px-4 text-sm font-semibold"
            onClick={() => {
              setValue(example);
              void check(example);
            }}
          >
            {example}
          </button>
        ))}
      </div>
      {status ? (
        <p role="status" className="mt-4 text-base">
          {status}
        </p>
      ) : null}
      <div aria-live="polite" className="mt-6">
        {result ? <ReviewedFoodCard item={result} large /> : null}
      </div>
    </div>
  );
}