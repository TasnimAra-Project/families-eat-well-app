"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { createBrowserSupabase } from "@/lib/supabase/client";

export function AuthForm({
  defaultMode = "login",
  compact = false,
}: {
  defaultMode?: "login" | "create";
  compact?: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "create">(defaultMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const supabase = createBrowserSupabase();
    if (!supabase) {
      setError("Accounts are not connected yet. Start the local database, then try again.");
      return;
    }

    setPending(true);
    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setPending(false);

    if (result.error) {
      const message = result.error.message;
      if (/failed to fetch/i.test(message)) {
        setError(
          "The app could not reach the account server. Start Docker Desktop, then in the few-web folder run npx supabase start, and try again.",
        );
      } else if (
        mode === "login" &&
        /invalid login credentials/i.test(message)
      ) {
        setError(
          "That email or password did not match. Local development resets wipe all accounts. Create account again, or use the email and password from after your last reset.",
        );
      } else {
        setError(message);
      }
      return;
    }

    if (mode === "create" && !result.data.session) {
      setError("Check your email to finish creating the account, then log in.");
      return;
    }

    router.push(mode === "create" ? "/welcome" : "/recipes");
    router.refresh();
  }

  const creating = mode === "create";

  return (
    <div className="w-full max-w-md rounded-[20px] bg-white px-6 py-8 shadow-sm">
      <h1 className="font-display text-4xl font-bold text-ink">Families Eat Well</h1>
      {compact ? (
        <p className="mt-4 text-base text-ink">
          {creating ? "Create a free account to save meal plans and grocery lists." : "Log in to pick up your meal plan and grocery list."}
        </p>
      ) : (
        <p className="mt-4 text-base text-ink">
          Recipes and meal ideas for pregnant and breastfeeding women who are working and keeping an eye on cost. Every recipe shows the time, the price, and why it helps you and your baby. A food safety verdict appears only when a source states one.
        </p>
      )}
      <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit}>
        <div className="flex flex-col gap-2">
          <label htmlFor="email" className="text-base font-semibold">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="min-h-11 rounded-2xl border-2 border-rose bg-white px-4 text-base text-ink"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="password" className="text-base font-semibold">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete={creating ? "new-password" : "current-password"}
            required
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="min-h-11 rounded-2xl border-2 border-rose bg-white px-4 text-base text-ink"
          />
        </div>
        {error ? (
          <p role="alert" className="text-base text-ink">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Please wait" : creating ? "Create account" : "Log in"}
        </Button>
      </form>
      <p className="mt-4 text-base">
        {creating ? "Already have an account?" : "New here?"}{" "}
        <Link href={creating ? "/login" : "/signup"} className="min-h-11 font-semibold underline decoration-2 underline-offset-4">
          {creating ? "Log in" : "Create account"}
        </Link>
      </p>
    </div>
  );
}
