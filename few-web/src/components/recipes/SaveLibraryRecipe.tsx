"use client";

import { useEffect, useState } from "react";
import { listSavedLibrarySlugs, removeLibrarySave, saveLibraryRecipe } from "@/lib/recipes/saved-library";
import { friendlyDbError } from "@/lib/supabase/schema-hint";

function SaveIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
      <path
        d="M7 4a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2h3a1 1 0 1 1 0 2h-1v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8H4a1 1 0 0 1 0-2h3V4z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SaveLibraryRecipe({ slug }: { slug: string }) {
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (slug.startsWith("mine-")) return;
    let active = true;
    listSavedLibrarySlugs()
      .then((slugs) => {
        if (active) setSaved(slugs.includes(slug));
      })
      .catch(() => {
        if (active) setSaved(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (slug.startsWith("mine-")) return null;

  async function toggle() {
    setPending(true);
    setStatus(null);
    try {
      if (saved) {
        await removeLibrarySave(slug);
        setSaved(false);
      } else {
        await saveLibraryRecipe(slug);
        setSaved(true);
      }
    } catch (error) {
      const raw = error instanceof Error ? error.message : "Could not update save.";
      setStatus(friendlyDbError(raw));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex items-center justify-end gap-2 px-4 pb-2 pt-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => void toggle()}
        className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border-2 px-2 transition-colors ${
          saved ? "border-brand bg-brand/15 text-brand-deep" : "border-border bg-card text-foreground hover:border-brand"
        }`}
        aria-pressed={saved}
        aria-label={saved ? "Saved to My recipes" : "Save to My recipes"}
        title={saved ? "Saved" : "Save to My recipes"}
      >
        <SaveIcon filled={saved} />
      </button>
      {status ? (
        <p role="status" className="max-w-[12rem] text-xs text-destructive">
          {status}
        </p>
      ) : null}
    </div>
  );
}