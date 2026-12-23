import { ArrowRight, BadgeCheck, QrCode, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PublicHeader } from "@/components/public-header";
import { PublicSearchForm } from "@/components/public-search-form";
import { APP_DESCRIPTION } from "@/lib/branding";
import { getCurrentUser } from "@/lib/session";
import { pathForRole } from "@/lib/routes";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect(pathForRole(user.rol));
  const showDemoDni = process.env.NODE_ENV !== "production";

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-ink-950">
      <div
        className="absolute inset-0 bg-[url('/images/loreto-amazon-hero.jpg')] bg-cover bg-center"
        aria-hidden="true"
      />
      <div className="absolute inset-0 bg-ink-950/45" aria-hidden="true" />
      <div
        className="absolute inset-0 bg-gradient-to-r from-ink-950/95 via-ink-950/70 to-ink-950/35"
        aria-hidden="true"
      />

      <PublicHeader />

      <section className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:gap-14 lg:px-8 lg:py-20">
        <div className="motion-enter">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-semibold text-brand-50 shadow-sm backdrop-blur-md">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Consulta pública sin iniciar sesión
          </div>
          <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-[3.5rem]">
            Verifica certificados y títulos de un estudiante CETPRO
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-white/80 sm:text-lg sm:leading-8">
            {APP_DESCRIPTION} Consulta por DNI o escanea el QR del estudiante para confirmar sus certificaciones validadas.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/15 bg-white/10 p-4 text-white shadow-sm backdrop-blur-md">
              <span className="icon-tile h-9 w-9 bg-white/10 text-brand-100 ring-white/15">
                <Search className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-bold">Buscar por DNI</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-4 text-white shadow-sm backdrop-blur-md">
              <span className="icon-tile h-9 w-9 bg-white/10 text-brand-100 ring-white/15">
                <QrCode className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-bold">Escanear QR</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/10 p-4 text-white shadow-sm backdrop-blur-md">
              <span className="icon-tile h-9 w-9 bg-white/10 text-brand-100 ring-white/15">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-bold">Ver validados</p>
            </div>
          </div>
        </div>

        <div className="motion-enter surface relative overflow-hidden bg-white/95 p-5 shadow-lift ring-1 ring-white/30 backdrop-blur-md sm:p-7">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-500 via-brand-600 to-brand-800" />
          <div className="mb-6">
            <p className="eyebrow">Consulta de documentos</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink-900">Buscar certificaciones</h2>
            <p className="mt-2 text-sm leading-6 text-ink-600">
              Ingresa el DNI del estudiante para ver sus certificados y títulos validados.
            </p>
          </div>
          <PublicSearchForm />
          {showDemoDni ? (
            <div className="surface-muted mt-5 px-3.5 py-3 text-sm text-ink-600">
              DNI de demostración: <span className="font-mono font-bold text-ink-800">45678903</span>
            </div>
          ) : null}
          <Link
            href="/login"
            className="group mt-5 inline-flex items-center gap-2 rounded-md text-sm font-bold text-brand-700 hover:text-brand-800"
          >
            Soy usuario institucional
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
