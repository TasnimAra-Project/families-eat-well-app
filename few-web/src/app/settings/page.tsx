import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { loadRecipeInbox } from "@/app/recipes/inbox";
import { SettingsPanel } from "@/components/settings/SettingsPanel";
import { loadProfile } from "@/lib/profile/load";
import { emptyProfile } from "@/lib/profile/types";
import type { PlanSlot } from "@/lib/plan/fill";
import type { PlanTemplate } from "@/lib/plan/store";
import { createServerSupabase } from "@/lib/supabase/server";

async function SettingsGate() {
  await connection();
  const supabase = await createServerSupabase();
  if (!supabase) redirect("/");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/");
  const profile = (await loadProfile(data.user.id)) ?? emptyProfile;
  const recipeInbox = await loadRecipeInbox();
  const templateResult = await supabase.from("plan_templates").select("id, name, slots").eq("user_id", data.user.id).order("created_at", { ascending: false });
  const templates: PlanTemplate[] = templateResult.error
    ? []
    : (templateResult.data ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name),
        slots: (row.slots as PlanSlot[]) ?? [],
      }));

  return (
    <main id="main">
      <section className="bg-hero">
        <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-16">
          <p className="text-sm font-extrabold uppercase tracking-[0.14em] text-brand-deep">Account</p>
          <h1 className="mt-2 text-4xl font-bold sm:text-5xl">Settings</h1>
        </div>
      </section>
      <div className="mx-auto max-w-xl px-4 py-8 sm:px-6">
        <SettingsPanel initial={profile} templates={templates} recipeInbox={recipeInbox} />
      </div>
    </main>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-blush" />}>
      <SettingsGate />
    </Suspense>
  );
}
