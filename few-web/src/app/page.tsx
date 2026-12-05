import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { createServerSupabase } from "@/lib/supabase/server";

async function HomeGate() {
  await connection();
  const supabase = await createServerSupabase();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) redirect("/recipes");
  }

  return (
    <main id="main">
      <LandingPage />
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-blush" />}>
      <HomeGate />
    </Suspense>
  );
}