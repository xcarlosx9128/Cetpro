import { ArrowRight, BadgeCheck, LogIn, QrCode, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PublicSearchForm } from "@/components/public-search-form";
import { getCurrentUser } from "@/lib/session";
import { pathForRole } from "@/lib/routes";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect(pathForRole(user.rol));
  const showDemoDni = process.env.NODE_ENV !== "production";

  return (
    <main className="min-h-screen">
      <header className="border-b border-ink-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" className="group flex min-w-0 items-center gap-3 rounded-lg">
            <span className="icon-tile bg-brand-600 text-white ring-brand-600 transition group-hover:bg-brand-700">
              <QrCode className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="eyebrow hidden sm:block">Verificación pública</span>
              <span className="block truncate text-lg font-extrabold tracking-tight text-ink-900 sm:text-xl">CETPRO QR</span>
            </span>
          </Link>
          <Link href="/login" className="btn-secondary px-3 sm:px-4" aria-label="Acceso institucional">
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Acceso institucional</span>
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:gap-14 lg:px-8 lg:py-20">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-brand-50 px-3.5 py-2 text-sm font-semibold text-brand-800 shadow-sm">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Consulta pública sin iniciar sesión
          </div>
          <h1 className="mt-6 max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-tight text-ink-900 sm:text-5xl lg:text-[3.5rem]">
            Verifica certificados y títulos de un estudiante CETPRO
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-ink-600 sm:text-lg sm:leading-8">
            Un reclutador, entidad o ciudadano puede buscar por DNI o escanear el QR del estudiante para confirmar sus certificaciones validadas.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <div className="surface p-4 shadow-sm">
              <span className="icon-tile h-9 w-9">
                <Search className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-bold text-ink-900">Buscar por DNI</p>
            </div>
            <div className="surface p-4 shadow-sm">
              <span className="icon-tile h-9 w-9">
                <QrCode className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-bold text-ink-900">Escanear QR</p>
            </div>
            <div className="surface p-4 shadow-sm">
              <span className="icon-tile h-9 w-9">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-bold text-ink-900">Ver validados</p>
            </div>
          </div>
        </div>

        <div className="surface relative overflow-hidden p-5 shadow-lift sm:p-7">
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
