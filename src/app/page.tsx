import { ArrowRight, BadgeCheck, QrCode, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { PublicSearchForm } from "@/components/public-search-form";
import { getCurrentUser } from "@/lib/session";
import { pathForRole } from "@/lib/routes";

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect(pathForRole(user.rol));

  return (
    <main className="min-h-screen bg-ink-50">
      <header className="border-b border-ink-100 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5">
          <Link href="/" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-600 text-white">
              <QrCode className="h-6 w-6" />
            </span>
            <span>
              <span className="block text-xl font-bold text-ink-900">CETPRO QR</span>
              <span className="block text-xs text-ink-500">Verificacion publica de certificaciones</span>
            </span>
          </Link>
          <Link href="/login" className="btn-secondary">Acceso institucional</Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-[1fr_420px] lg:items-center">
        <div>
          <div className="inline-flex items-center gap-2 rounded-md bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700">
            <ShieldCheck className="h-4 w-4" />
            Consulta publica sin login
          </div>
          <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-normal text-ink-900 sm:text-5xl">
            Verifica certificados y titulos de un estudiante CETPRO
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-ink-500">
            Un reclutador, entidad o ciudadano puede buscar por DNI o escanear el QR del estudiante para confirmar sus certificaciones validadas.
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-ink-100 bg-white p-4">
              <Search className="h-5 w-5 text-brand-600" />
              <p className="mt-3 text-sm font-semibold text-ink-900">Buscar por DNI</p>
            </div>
            <div className="rounded-lg border border-ink-100 bg-white p-4">
              <QrCode className="h-5 w-5 text-brand-600" />
              <p className="mt-3 text-sm font-semibold text-ink-900">Escanear QR</p>
            </div>
            <div className="rounded-lg border border-ink-100 bg-white p-4">
              <BadgeCheck className="h-5 w-5 text-brand-600" />
              <p className="mt-3 text-sm font-semibold text-ink-900">Ver validados</p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-ink-100 bg-white p-5 shadow-soft">
          <div className="mb-5">
            <h2 className="text-xl font-bold text-ink-900">Buscar certificaciones</h2>
            <p className="mt-1 text-sm text-ink-500">
              Ingresa el DNI del estudiante para ver sus certificados y titulos validados.
            </p>
          </div>
          <PublicSearchForm />
          <div className="mt-5 rounded-md bg-ink-50 p-3 text-sm text-ink-500">
            Prueba con el seed: <span className="font-mono font-semibold text-ink-700">45678903</span>
          </div>
          <Link href="/login" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-700">
            Soy usuario institucional
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
