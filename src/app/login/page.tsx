import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/login-form";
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

      <div className="flex flex-1 flex-col items-center justify-center px-4 py-6 sm:py-10">
        <section className="motion-enter surface relative w-full max-w-md overflow-hidden bg-[#f7f7f7] p-6 shadow-lift sm:px-8 sm:pb-8">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-500 via-brand-600 to-brand-800" />
          <header className="mb-6 text-center">
            <Image
              src="/images/drel-loreto.jpg"
              alt="Dirección Regional de Educación de Loreto"
              width={1600}
              height={708}
              sizes="(min-width: 448px) 352px, 80vw"
              className="mx-auto mb-2 h-auto w-full max-w-[352px]"
              priority
            />
            <h1 className="text-2xl font-extrabold tracking-tight text-ink-900">Acceso institucional</h1>
            <p className="mt-2 text-sm leading-6 text-ink-600">{APP_DESCRIPTION}</p>
          </header>
          <LoginForm />
          {showDemoCredentials ? (
            <div className="surface-muted mt-6 p-4 text-xs leading-5 text-ink-600">
              <p className="font-bold text-ink-800">Credenciales de demostración</p>
              <p className="mt-1 break-words font-mono">admin@drel.gob.pe / Admin123!</p>
            </div>
          ) : null}
        </section>
        <Link href="/" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-white hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
