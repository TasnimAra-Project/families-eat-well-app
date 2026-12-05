"use client";

import { usePathname } from "next/navigation";
import { MarketingHeader } from "@/components/landing/MarketingHeader";
import { isMarketingPath } from "@/components/landing/marketing-paths";
import { SiteNav } from "@/components/site/SiteNav";

export function HeaderSwitch({ signedIn }: { signedIn: boolean }) {
  const pathname = usePathname() ?? "/";
  if (!signedIn && isMarketingPath(pathname)) return <MarketingHeader />;
  return <SiteNav signedIn={signedIn} />;
}