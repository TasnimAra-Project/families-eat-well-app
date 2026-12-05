"use client";

import Link from "next/link";
import type { RecipeInboxRow } from "@/app/recipes/inbox";

export function SettingsRecipeInbox({ items }: { items: RecipeInboxRow[] }) {
  const unread = items.filter((item) => !item.readAt);

  return (
    <section className="mt-8 rounded-[1.5rem] border border-border bg-card p-5 shadow-soft">
      <h2 className="font-display text-2xl font-bold">Shared recipes</h2>
      {unread.length > 0 ? (
        <p className="mt-2 text-base font-semibold text-brand-deep">
          {unread.length === 1 ? "1 new recipe" : `${unread.length} new recipes`}
        </p>
      ) : (
        <p className="mt-2 text-base text-muted-foreground">When someone shares a recipe with you in the app, it shows up here.</p>
      )}
      {items.length === 0 ? null : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.id}>
              <Link
                href={`/recipes/inbox/${item.id}`}
                className={`block rounded-2xl border px-4 py-3 text-base ${item.readAt ? "border-border" : "border-brand bg-blush-deep/40"}`}
              >
                <span className="font-semibold">{item.recipeTitle}</span>
                <span className="mt-1 block text-sm text-muted-foreground">
                  From {item.senderLabel}
                  {!item.readAt ? " · New" : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}