import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { createServerSupabase } from "@/lib/supabase/server";

async function SignupGate() {
  await connection();
  const supabase = await createServerSupabase();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) redirect("/recipes");
  }

  return (
    <main id="main" className="flex min-h-full flex-col">
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <AuthForm defaultMode="create" compact />
      </div>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-blush" />}>
      <SignupGate />
    </Suspense>
  );
}