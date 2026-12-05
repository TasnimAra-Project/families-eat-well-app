import Image from "next/image";
import Link from "next/link";
import { LandingTryEat } from "@/components/landing/LandingTryEat";
import { Decoration } from "@/components/ui/Decoration";
import { HERO_PHOTOS, pexelsSrc } from "@/lib/landing/pexels";

const FEATURES = [
  {
    title: "Quick, cheap recipes",
    body: "Every recipe takes 40 minutes or less, and most cost under $1.50 a serving.",
    tint: "bg-saffron-soft",
  },
  {
    title: "Can I eat this?",
    body: "Type any food and get a clear answer: Okay, Okay if prepared safely, Limit or Avoid, with the reason and the source.",
    tint: "bg-blush-deep",
  },
  {
    title: "Check any recipe",
    body: "Drop in a recipe link from any website. We flag unsafe ingredients and steps and show a safe swap.",
    tint: "bg-lavender-soft",
  },
  {
    title: "Plan and shop",
    body: "Plan your week, get one grocery list, and send it to your notes or your Amazon cart.",
    tint: "bg-leaf-soft",
  },
] as const;

const STEPS = [
  { title: "Tell us about you", body: "Trimester or breastfeeding, diet, time and budget." },
  { title: "Pick or check a recipe", body: "Filter by time and cost, or drop in your own." },
  { title: "Cook and shop", body: "Cook mode with timers, and a grocery list in one tap." },
] as const;

const AGENCIES = [
  { short: "FDA", long: "U.S. Food and Drug Administration" },
  { short: "CDC", long: "Centers for Disease Control and Prevention" },
  { short: "ACOG", long: "American College of Obstetricians and Gynecologists" },
  { short: "NIH", long: "National Institutes of Health" },
  { short: "USDA", long: "U.S. Department of Agriculture" },
] as const;

const FAQS = [
  { q: "Is it free?", a: "Yes. Families Eat Well is free to use, with no ads." },
  {
    q: "Is this medical advice?",
    a: "No. This is general information. Ask your doctor or midwife about your own diet, especially if you have a health condition or special diet.",
  },
  {
    q: "Where do the safety rules come from?",
    a: "From public guidance by the FDA, CDC, ACOG, NIH and USDA. Every answer shows its source so you can read more.",
  },
  {
    q: "Do I need an account?",
    a: "No to browse recipes and to use Can I eat this?. Yes to save your meal plans and grocery lists.",
  },
  {
    q: "Does it work on my phone?",
    a: "Yes. It is made for phones first, so you can check a food at the store or cook from your kitchen counter.",
  },
] as const;

function SectionHeading({ id, eyebrow, title, intro }: { id: string; eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-berry">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-balance font-display text-3xl font-bold sm:text-4xl">
        {title}
      </h2>
      {intro ? <p className="mt-3 text-lg text-ink/75">{intro}</p> : null}
    </div>
  );
}

export function LandingPage() {
  const p = HERO_PHOTOS;
  return (
    <>
      <section className="landing-hero relative overflow-hidden" aria-labelledby="hero-title">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pb-24 lg:pt-16">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-bold text-berry shadow-sm">
              For pregnant and breastfeeding moms
            </p>
            <h1 id="hero-title" className="mt-5 text-balance font-display text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-6xl">
              Good food for you and baby, <span className="text-berry">in the time you have.</span>
            </h1>
            <p className="mt-5 text-lg text-ink/80 sm:text-xl">
              Quick, low-cost recipes for pregnant and breastfeeding moms, every one checked against FDA, CDC and ACOG
              food-safety guidance.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className="landing-btn-primary text-center">
                Sign up free
              </Link>
              <Link href="/recipes" className="landing-btn-outline text-center">
                Browse recipes
              </Link>
            </div>
            <p className="mt-4 text-sm font-semibold text-ink/70">Free. No ads. Works on your phone.</p>
          </div>
          <div className="relative mx-auto w-full max-w-lg p-6 sm:p-8">
            <Decoration kind="butterfly" flutter className="landing-drift absolute left-0 top-0 h-10 w-12 text-berry sm:h-12 sm:w-14" />
            <Decoration kind="butterfly" flutter className="landing-drift absolute -right-1 bottom-10 h-9 w-11 text-saffron sm:h-11 sm:w-13" />
            <Decoration kind="leaf" className="landing-sway absolute -bottom-1 left-2 h-14 w-10 text-leaf sm:h-16 sm:w-12" />
            <Decoration kind="sprig" className="landing-sway absolute right-2 -top-1 h-12 w-9 text-lavender" />
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <figure className="row-span-2 overflow-hidden rounded-[1.75rem] shadow-md ring-4 ring-white">
                <Image
                  src={pexelsSrc(p.pregnant.id, 640)}
                  alt={p.pregnant.alt}
                  width={400}
                  height={600}
                  priority
                  className="h-full w-full object-cover object-[50%_30%]"
                />
              </figure>
              <figure className="mt-6 overflow-hidden rounded-[1.75rem] shadow-md ring-4 ring-white">
                <Image
                  src={pexelsSrc(p.motherBaby.id, 480)}
                  alt={p.motherBaby.alt}
                  width={400}
                  height={440}
                  className="aspect-[10/11] h-full w-full object-cover object-[50%_40%]"
                />
              </figure>
              <figure className="overflow-hidden rounded-[1.75rem] shadow-md ring-4 ring-white">
                <Image
                  src={pexelsSrc(p.bowl.id, 480)}
                  alt={p.bowl.alt}
                  width={400}
                  height={400}
                  className="aspect-square h-full w-full object-cover object-[50%_70%]"
                />
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-24" aria-labelledby="what-title">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading id="what-title" eyebrow="What it does" title="Everything you need to eat well, without the worry" />
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feature) => (
              <li key={feature.title} className={`${feature.tint} rounded-[1.75rem] p-6 transition-transform duration-300 hover:-translate-y-1`}>
                <h3 className="text-xl font-bold">{feature.title}</h3>
                <p className="mt-2 text-ink/85">{feature.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="how" className="bg-white py-16 sm:py-24" aria-labelledby="how-title">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading id="how-title" eyebrow="How it works" title="Three steps to dinner" />
          <ol className="relative mt-12 grid gap-8 md:grid-cols-3 md:gap-6">
            {STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-4 md:flex-col md:items-center md:text-center">
                <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-berry font-display text-3xl font-bold text-white shadow-sm">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-xl font-bold md:mt-2">{step.title}</h3>
                  <p className="mt-1 text-ink/75">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="try" className="py-16 sm:py-24" aria-labelledby="try-title">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <SectionHeading
            id="try-title"
            eyebrow="Try it now"
            title="Can I eat this?"
            intro="No account needed. Type a food and get a clear answer with the reason and the source."
          />
          <div className="mt-10">
            <LandingTryEat />
          </div>
        </div>
      </section>

      <section className="border-y-2 border-rose bg-white py-12" aria-labelledby="trust-title">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <h2 id="trust-title" className="text-base font-bold text-ink/70">
            Built on guidance from
          </h2>
          <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 sm:gap-x-12">
            {AGENCIES.map((agency) => (
              <li key={agency.short} className="font-display text-3xl font-bold text-ink/80 sm:text-4xl">
                <abbr title={agency.long} className="no-underline">
                  {agency.short}
                </abbr>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" className="py-16 sm:py-24" aria-labelledby="faq-title">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <SectionHeading id="faq-title" eyebrow="Questions" title="Good to know" />
          <div className="mt-10 space-y-3">
            {FAQS.map((item) => (
              <details key={item.q} className="rounded-2xl border-2 border-rose bg-white px-5">
                <summary className="min-h-14 cursor-pointer list-none py-4 text-lg font-bold marker:content-none [&::-webkit-details-marker]:hidden">
                  {item.q}
                </summary>
                <p className="pb-4 text-base text-ink/80">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-8 sm:px-6" aria-labelledby="cta-title">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-berry via-berry to-saffron px-6 py-16 text-center text-white sm:px-12 sm:py-20">
          <Decoration kind="butterfly" flutter className="absolute left-6 top-6 h-12 w-14 text-white/90" />
          <Decoration kind="butterfly" flutter className="absolute bottom-6 right-6 h-10 w-12 text-white/80" />
          <h2 id="cta-title" className="relative text-balance font-display text-4xl font-bold sm:text-5xl">
            Start cooking with confidence.
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/90">
            Free recipes, clear food answers and one grocery list for your week.
          </p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/signup" className="landing-btn-primary border-2 border-transparent bg-saffron text-ink">
              Sign up free
            </Link>
            <Link href="/login" className="landing-btn-outline border-white bg-white/10 text-white hover:bg-white/20">
              Log in
            </Link>
          </div>
        </div>
      </section>

    </>
  );
}