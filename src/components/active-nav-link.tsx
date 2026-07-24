"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type ActiveNavLinkProps = {
  href: string;
  variant: "desktop" | "mobile";
  children: React.ReactNode;
};

export function ActiveNavLink({ href, variant, children }: ActiveNavLinkProps) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  const className = variant === "desktop"
    ? `group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition duration-200 before:absolute before:inset-y-2.5 before:left-0 before:w-1 before:rounded-r-full before:transition-colors ${
        active
          ? "bg-white/[0.08] text-white shadow-sm ring-1 ring-inset ring-white/10 before:bg-brand-400"
          : "text-ink-300 before:bg-transparent hover:bg-white/[0.055] hover:text-white"
      }`
    : `inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-bold transition duration-200 ${
        active
          ? "border-brand-200 bg-brand-50 text-brand-800 shadow-sm"
          : "border-ink-200 bg-white text-ink-600 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-800"
      }`;

  return (
    <Link href={href} className={className} aria-current={active ? "page" : undefined}>
      {children}
    </Link>
  );
}
