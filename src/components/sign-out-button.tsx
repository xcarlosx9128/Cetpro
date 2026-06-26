"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: "/login" })}
      className="btn-secondary w-full justify-start"
      title="Cerrar sesion"
    >
      <LogOut className="h-4 w-4" />
      Cerrar sesion
    </button>
  );
}
