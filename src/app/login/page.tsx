import { QrCode } from "lucide-react";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/login-form";
import { pathForRole } from "@/lib/routes";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(pathForRole(user.rol));
  const showDemoCredentials = process.env.NODE_ENV !== "production";

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4 py-12 sm:py-16">
      <div className="pointer-events-none absolute -left-24 top-16 -z-10 h-72 w-72 rounded-full bg-brand-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 bottom-0 -z-10 h-80 w-80 rounded-full bg-brand-50 blur-3xl" />

      <section className="surface relative w-full max-w-md overflow-hidden p-6 shadow-lift sm:p-8">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-500 via-brand-600 to-brand-800" />
        <div className="mb-7 flex items-center gap-4">
          <span className="icon-tile h-14 w-14 bg-brand-600 text-white ring-brand-600">
            <QrCode className="h-7 w-7" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="eyebrow">Acceso institucional</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900">CETPRO QR</h1>
          </div>
        </div>
        <LoginForm />
        {showDemoCredentials ? (
          <div className="surface-muted mt-6 p-4 text-xs leading-5 text-ink-600">
            <p className="font-bold text-ink-800">Credenciales de demostración</p>
            <p className="mt-1 break-words font-mono">admin@drel.gob.pe / Admin123!</p>
          </div>
        ) : null}
      </section>
    </main>
  );
}
