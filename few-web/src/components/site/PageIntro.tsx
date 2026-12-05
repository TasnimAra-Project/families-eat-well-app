import type { ReactNode } from "react";

export function PageIntro({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <section className="bg-hero">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        {eyebrow ? (
          <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-brand-deep">{eyebrow}</p>
        ) : null}
        <h1 className="mt-2 text-balance text-4xl font-bold sm:text-5xl">{title}</h1>
        {children ? <div className="mt-4 text-lg text-muted-foreground">{children}</div> : null}
      </div>
    </section>
  );
}