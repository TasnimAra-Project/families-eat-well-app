export function MarketingProse({ children }: { children: React.ReactNode }) {
  return (
    <div className="prose-landing mx-auto max-w-3xl space-y-5 px-4 py-12 sm:px-6 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-bold">
      {children}
    </div>
  );
}

export function MarketingIntro({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <section className="bg-hero">
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-brand-deep">{eyebrow}</p>
        <h1 className="mt-2 text-balance text-4xl font-bold sm:text-5xl">{title}</h1>
        {intro ? <p className="mt-4 text-lg text-muted-foreground">{intro}</p> : null}
      </div>
    </section>
  );
}