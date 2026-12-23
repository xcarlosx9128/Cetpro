import { redirect } from "next/navigation";

import { LoginForm } from "@/components/login-form";
import { PublicHeader } from "@/components/public-header";
import { APP_DESCRIPTION } from "@/lib/branding";
import { pathForRole } from "@/lib/routes";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(pathForRole(user.rol));
  const showDemoCredentials = process.env.NODE_ENV !== "production";

  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-hidden bg-ink-950">
      <div
        className="absolute inset-0 -z-20 bg-[url('/images/loreto-amazon-hero.jpg')] bg-cover bg-center"
        aria-hidden="true"
      />
      <div className="absolute inset-0 -z-10 bg-ink-950/55" aria-hidden="true" />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-br from-ink-950/70 via-brand-950/35 to-ink-950/60"
        aria-hidden="true"
      />

      <PublicHeader login />
      <div className="flex flex-1 items-center justify-center px-4 py-10 sm:py-14">
        <section className="motion-enter surface relative w-full max-w-md overflow-hidden bg-white/95 p-6 shadow-lift ring-1 ring-white/30 backdrop-blur-md sm:p-8">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-500 via-brand-600 to-brand-800" />
          <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Acceso institucional</h1>
          <p className="mb-6 mt-2 text-sm leading-6 text-ink-600">{APP_DESCRIPTION}</p>
          <LoginForm />
          {showDemoCredentials ? (
            <div className="surface-muted mt-6 p-4 text-xs leading-5 text-ink-600">
              <p className="font-bold text-ink-800">Credenciales de demostración</p>
              <p className="mt-1 break-words font-mono">admin@drel.gob.pe / Admin123!</p>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}
