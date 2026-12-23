import Image from "next/image";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/login-form";
import { BackLink } from "@/components/back-link";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/branding";
import { pathForRole } from "@/lib/routes";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(pathForRole(user.rol));
  const showDemoCredentials = process.env.NODE_ENV !== "production";

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-ink-950 px-4 py-12 sm:py-16">
      <div
        className="absolute inset-0 -z-20 bg-[url('/images/loreto-amazon-hero.jpg')] bg-cover bg-center"
        aria-hidden="true"
      />
      <div className="absolute inset-0 -z-10 bg-ink-950/55" aria-hidden="true" />
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-br from-ink-950/70 via-brand-950/35 to-ink-950/60"
        aria-hidden="true"
      />

      <section className="motion-enter surface relative w-full max-w-md overflow-hidden bg-white/95 p-6 shadow-lift ring-1 ring-white/30 backdrop-blur-md sm:p-8">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-500 via-brand-600 to-brand-800" />
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <BackLink href="/" label="Volver al inicio" />
          <Image
            src="/images/drel-loreto.jpg"
            alt="Dirección Regional de Educación de Loreto"
            width={1600}
            height={708}
            sizes="(min-width: 640px) 160px, 120px"
            className="h-auto w-[120px] rounded-md sm:w-40"
            priority
          />
        </div>
        <div className="mb-7">
          <p className="eyebrow">Acceso institucional</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink-900">{APP_NAME}</h1>
        </div>
        <p className="mb-6 -mt-2 text-sm leading-6 text-ink-500">{APP_DESCRIPTION}</p>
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
