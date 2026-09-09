"use client";

import { usePathname } from "next/navigation";

import { BackLink } from "@/components/back-link";
import { getBackNavigation } from "@/lib/back-navigation";

export function PageBackLink() {
  const pathname = usePathname();
  const destination = getBackNavigation(pathname);

  return destination ? <div className="mb-4"><BackLink {...destination} /></div> : null;
}
