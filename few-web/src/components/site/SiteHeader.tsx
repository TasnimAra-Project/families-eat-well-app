import { Suspense } from "react";
import { connection } from "next/server";
import { HeaderSwitch } from "@/components/site/HeaderSwitch";
import { createServerSupabase } from "@/lib/supabase/server";

async function SignedInHeader() {
  await connection();
  const supabase = await createServerSupabase();
  let signedIn = false;
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    signedIn = Boolean(data.user);
  }
  return <HeaderSwitch signedIn={signedIn} />;
}

export function SiteHeader() {
  return (
    <Suspense fallback={<HeaderSwitch signedIn={false} />}>
      <SignedInHeader />
    </Suspense>
  );
}
