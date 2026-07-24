"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="inline-flex min-h-10 w-full items-center justify-start gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-semibold text-ink-300 transition hover:border-white/15 hover:bg-white/[0.09] hover:text-white"
      title="Cerrar sesion"
    >
      <LogOut className="h-4 w-4" />
      Cerrar sesion
    </button>
  );
}
