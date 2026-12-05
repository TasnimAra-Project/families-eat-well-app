"use client";

import Link from "next/link";
import { useState } from "react";
import { Decoration } from "@/components/ui/Decoration";

const MENU = [
  { href: "/recipes", label: "Browse recipes" },
  { href: "/#try", label: "Can I eat this?" },
  { href: "/#how", label: "How it works" },
  { href: "/#faq", label: "Questions" },
  { href: "/sources", label: "Sources" },
  { href: "/about", label: "About" },
];

export function MarketingHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-display text-xl font-bold text-brand sm:text-2xl">
          <Decoration kind="butterfly" flutter className="h-8 w-10 text-brand" />
          <span>Families Eat Well</span>
        </Link>

        <div className="hidden items-center gap-3 md:flex">
          <Link href="/login" className="landing-btn-outline">
            Log in
          </Link>
          <Link href="/signup" className="landing-btn-primary">
            Sign up free
          </Link>
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <Link href="/login" className="inline-flex min-h-11 items-center px-3 font-bold text-brand-deep underline-offset-4 hover:underline">
            Log in
          </Link>
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border-2 border-border bg-card"
            aria-expanded={open}
            aria-controls="marketing-menu"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="sr-only">Open menu</span>
            <span aria-hidden="true" className="text-xl leading-none">
              {open ? "×" : "☰"}
            </span>
          </button>
        </div>
      </div>
      {open ? (
        <div id="marketing-menu" className="border-t border-border bg-card px-4 py-4 md:hidden">
          <nav aria-label="Main" className="flex flex-col gap-1">
            {MENU.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex min-h-12 items-center rounded-xl px-3 text-lg font-semibold hover:bg-accent"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <Link href="/signup" className="landing-btn-primary mt-4 w-full" onClick={() => setOpen(false)}>
            Sign up free
          </Link>
        </div>
      ) : null}
    </header>
  );
}