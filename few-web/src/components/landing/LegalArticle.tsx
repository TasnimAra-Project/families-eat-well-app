import type { ReactNode } from "react";
import Link from "next/link";
import { MarketingIntro, MarketingProse } from "@/components/landing/MarketingProse";

const LEGAL_LINKS = [
  { href: "/about", label: "About" },
  { href: "/sources", label: "Sources" },
  { href: "/privacy", label: "Privacy" },
  { href: "/contact", label: "Contact" },
] as const;

export function LegalArticle({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  return (
    <main id="main">
      <MarketingIntro eyebrow={eyebrow} title={title} intro={intro} />
      <nav className="mx-auto max-w-3xl px-4 sm:px-6" aria-label="Legal pages">
        <ul className="flex flex-wrap gap-2 border-b border-border pb-6">
          {LEGAL_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="inline-flex min-h-11 items-center rounded-full border-2 border-border bg-card px-4 text-sm font-semibold hover:border-brand-deep hover:text-brand-deep"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <MarketingProse>{children}</MarketingProse>
    </main>
  );
}