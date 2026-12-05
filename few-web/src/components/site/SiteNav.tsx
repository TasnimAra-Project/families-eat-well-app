"use client";



import Link from "next/link";

import { usePathname, useRouter } from "next/navigation";

import { Decoration } from "@/components/ui/Decoration";

import { createBrowserSupabase } from "@/lib/supabase/client";



const LINKS = [

  { href: "/recipes", label: "Recipes" },
  { href: "/recipes/my", label: "My recipes" },

  { href: "/plan", label: "Plan" },

  { href: "/eat", label: "Can I eat this" },

  { href: "/list", label: "Grocery list" },

];



export function SiteNav({ signedIn }: { signedIn: boolean }) {

  const pathname = usePathname();

  const router = useRouter();



  async function logOut() {

    const supabase = createBrowserSupabase();

    if (supabase) await supabase.auth.signOut();

    router.push("/");

    router.refresh();

  }



  return (

    <header className="no-print sticky top-0 z-40 shrink-0 border-b border-border/70 bg-background/90 backdrop-blur-md">

      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">

        <Link

          href="/"

          className="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 font-display text-xl font-bold text-brand sm:text-2xl"

        >

          <Decoration kind="butterfly" flutter className="h-8 w-10 text-brand" />

          <span>Families Eat Well</span>

        </Link>

        <nav className="flex items-center justify-start gap-2 overflow-x-auto sm:justify-end" aria-label="Pages">

          {LINKS.map((link) => {

            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);

            const isPlan = link.href === "/plan";

            return (

              <Link

                key={link.href}

                href={link.href}

                aria-current={active ? "page" : undefined}

                className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-4 text-base font-bold ${

                  active

                    ? isPlan

                      ? "border-2 border-foreground/25 bg-blush-deep text-foreground"

                      : "bg-primary text-primary-foreground shadow-soft"

                    : "border-2 border-border bg-card text-foreground hover:border-brand-deep hover:text-brand-deep"

                }`}

              >

                {link.label}

              </Link>

            );

          })}

          {signedIn ? (

            <Link

              href="/settings"

              aria-current={pathname === "/settings" ? "page" : undefined}

              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-4 text-base font-bold ${

                pathname === "/settings"

                  ? "bg-primary text-primary-foreground shadow-soft"

                  : "border-2 border-border bg-card text-foreground hover:border-brand-deep hover:text-brand-deep"

              }`}

            >

              Settings

            </Link>

          ) : null}

          {signedIn ? (

            <button

              type="button"

              onClick={() => void logOut()}

              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full border-2 border-foreground/25 bg-card px-4 text-base font-bold hover:border-brand-deep hover:text-brand-deep"

            >

              Log out

            </button>

          ) : null}

        </nav>

      </div>

    </header>

  );

}
