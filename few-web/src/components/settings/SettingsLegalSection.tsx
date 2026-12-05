import Link from "next/link";
import { Decoration } from "@/components/ui/Decoration";

const LINKS = [
  { href: "/about", label: "About" },
  { href: "/sources", label: "Sources" },
  { href: "/privacy", label: "Privacy" },
  { href: "/contact", label: "Contact" },
] as const;

export function SettingsLegalSection() {
  return (
    <section className="mt-8 rounded-[1.5rem] border border-border bg-card p-5 shadow-soft">
      <div className="flex items-center gap-2 font-display text-xl font-bold text-brand">
        <Decoration kind="butterfly" className="h-7 w-9 text-brand" />
        Families Eat Well
      </div>
      <p className="mt-3 text-base text-muted-foreground">
        This is general information, not medical advice. Ask your doctor or midwife about your own diet.
      </p>
      <nav className="mt-4" aria-label="About the app">
        <ul className="flex flex-wrap gap-2">
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="inline-flex min-h-11 items-center rounded-full border-2 border-border bg-background px-4 font-semibold hover:border-brand-deep hover:text-brand-deep"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}