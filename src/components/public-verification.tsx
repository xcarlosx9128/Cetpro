import { BadgeCheck, ExternalLink, FileCheck2, LogIn, QrCode } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { BackLink } from "@/components/back-link";
import { PublicSearchForm } from "@/components/public-search-form";
import { APP_NAME } from "@/lib/branding";
import { formatDate, fullName, maskDni, tipoDocumentoLabels } from "@/lib/format";

type PublicStudent = {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  publicToken: string;
  cetpro: {
    nombre: string;
    ugel: { nombre: string };
  };
  planEstudio: {
    codigoProgramaCnof: string;
    nombrePrograma: string;
    nivelFormacion: { nombre: string };
  };
  documentos: Array<{
    id: string;
    tipo: keyof typeof tipoDocumentoLabels;
    numeroDocumento: string;
    nombrePrograma: string;
    modulo: string | null;
    nombreModulo: string | null;
    fechaEmision: Date;
    cetpro: { nombre: string };
  }>;
};

function publicStudentUrl(token: string) {
  const base = process.env.APP_PUBLIC_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/verificar/${token}`;
}

export function PublicHeader() {
  return (
    <header className="border-b border-ink-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/" className="group flex min-w-0 items-center gap-3 rounded-lg">
          <span className="icon-tile bg-brand-600 text-white ring-brand-600 transition group-hover:bg-brand-700">
            <QrCode className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="eyebrow hidden sm:block">Verificación pública</span>
            <span className="block truncate text-lg font-extrabold tracking-tight text-ink-900 sm:text-xl">{APP_NAME}</span>
          </span>
        </Link>
        <Link href="/login" className="btn-secondary px-3 sm:px-4" aria-label="Acceso institucional">
          <LogIn className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Acceso institucional</span>
        </Link>
      </div>
    </header>
  );
}

export function PublicStudentResult({ estudiante }: { estudiante: PublicStudent }) {
  const verificationPath = `/verificar/${estudiante.publicToken}`;
  const qrSrc = `/api/public-qr/${estudiante.publicToken}`;
  const publicUrl = publicStudentUrl(estudiante.publicToken);

  return (
    <article
      className="rounded-2xl border border-ink-200 bg-white/50 p-2.5 shadow-sm sm:p-4 lg:p-5"
      aria-labelledby={`estudiante-${estudiante.id}-titulo`}
    >
      <div className="space-y-5 sm:space-y-6">
        <section className="surface relative overflow-hidden p-5 sm:p-6">
          <div className="absolute inset-y-0 left-0 w-1 bg-emerald-500" />
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between md:gap-8">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-700">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-wide">Registro encontrado</span>
              </div>
              <h2
                id={`estudiante-${estudiante.id}-titulo`}
                className="mt-4 break-words text-2xl font-extrabold tracking-tight text-ink-900 sm:text-3xl"
              >
                {fullName(estudiante)}
              </h2>
              <p className="mt-1.5 text-sm font-medium text-ink-500">DNI {maskDni(estudiante.dni)}</p>
            </div>

            <dl className="surface-muted grid gap-4 p-4 text-sm sm:grid-cols-2 md:w-[23rem] md:grid-cols-1">
              <div>
                <dt className="text-[0.6875rem] font-bold uppercase tracking-wider text-ink-500">CETPRO</dt>
                <dd className="mt-1 font-bold leading-5 text-ink-900">{estudiante.cetpro.nombre}</dd>
              </div>
              <div>
                <dt className="text-[0.6875rem] font-bold uppercase tracking-wider text-ink-500">UGEL</dt>
                <dd className="mt-1 leading-5 text-ink-700">{estudiante.cetpro.ugel.nombre}</dd>
              </div>
              <div>
                <dt className="text-[0.6875rem] font-bold uppercase tracking-wider text-ink-500">Programa</dt>
                <dd className="mt-1 leading-5 text-ink-700">
                  <span className="font-mono font-semibold text-ink-900">{estudiante.planEstudio.codigoProgramaCnof}</span>
                  {" - "}{estudiante.planEstudio.nombrePrograma}
                </dd>
              </div>
              <div>
                <dt className="text-[0.6875rem] font-bold uppercase tracking-wider text-ink-500">Nivel de formación</dt>
                <dd className="mt-1 leading-5 text-ink-700">{estudiante.planEstudio.nivelFormacion.nombre}</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="surface p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
            <Link
              href={verificationPath}
              className="mx-auto shrink-0 rounded-xl sm:mx-0"
              aria-label="Abrir verificación pública"
            >
              <Image
                src={qrSrc}
                alt="Código QR para abrir la verificación pública"
                width={160}
                height={160}
                unoptimized
                className="h-40 w-40 rounded-xl border border-ink-200 bg-white p-3 shadow-sm"
              />
            </Link>
            <div className="min-w-0 text-center sm:text-left">
              <h3 className="eyebrow">QR de acceso público</h3>
              <p className="mt-2 text-lg font-bold text-ink-900">Escanea para abrir la verificación</p>
              <p
                className="mt-3 overflow-hidden break-words rounded-lg border border-ink-100 bg-ink-50 px-3 py-2 text-left font-mono text-xs leading-5 text-ink-500"
                title={publicUrl}
              >
                {publicUrl}
              </p>
              <Link href={verificationPath} className="btn-secondary mt-4 w-full sm:w-auto">
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                Abrir enlace
              </Link>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Documentos publicados</p>
              <h2 className="mt-1.5 text-xl font-extrabold tracking-tight text-ink-900">Certificados y títulos validados</h2>
            </div>
            <span className="rounded-full border border-ink-200 bg-white px-3 py-1 text-xs font-bold text-ink-600 shadow-sm">
              {estudiante.documentos.length} {estudiante.documentos.length === 1 ? "documento" : "documentos"}
            </span>
          </div>
          {estudiante.documentos.length ? (
            <div className="table-wrap">
              <table className="table min-w-[980px]">
                <thead>
                  <tr>
                    <th>Tipo</th>
                    <th>Código de Registro Institucional</th>
                    <th>Programa</th>
                    <th>Módulo</th>
                    <th>Fecha de emisión</th>
                    <th>Estado</th>
                    <th>CETPRO emisor</th>
                  </tr>
                </thead>
                <tbody>
                  {estudiante.documentos.map((documento) => (
                    <tr key={documento.id}>
                      <td>{tipoDocumentoLabels[documento.tipo]}</td>
                      <td className="whitespace-nowrap font-mono text-xs font-bold text-ink-900">
                        {documento.numeroDocumento}
                      </td>
                      <td>{documento.nombrePrograma}</td>
                      <td>
                        <p>{documento.modulo ?? "-"}</p>
                        {documento.nombreModulo ? (
                          <p className="text-xs text-ink-500">{documento.nombreModulo}</p>
                        ) : null}
                      </td>
                      <td className="whitespace-nowrap">{formatDate(documento.fechaEmision)}</td>
                      <td>
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          Validado
                        </span>
                      </td>
                      <td>{documento.cetpro.nombre}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="Sin certificaciones validadas"
              description="El estudiante existe, pero aún no tiene certificados o títulos validados publicados."
            />
          )}
        </section>

        <div className="surface-muted flex items-start gap-3 border-brand-100 bg-brand-50/60 p-4 text-xs leading-5 text-ink-600">
          <span className="icon-tile h-8 w-8 bg-white text-brand-700">
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <p>
            Esta consulta pública muestra solo documentos en estado validado. No expone teléfono, correo, dirección ni datos internos.
          </p>
        </div>
      </div>
    </article>
  );
}

export function PublicVerificationShell({
  children,
  searchDni
}: {
  children: React.ReactNode;
  searchDni?: string;
}) {
  return (
    <main className="min-h-screen">
      <PublicHeader />
      <section className="motion-page mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-5"><BackLink href="/" label="Volver al inicio" /></div>
        <div className="surface mb-8 p-4 sm:p-5">
          <PublicSearchForm defaultDni={searchDni} />
        </div>
        {children}
      </section>
    </main>
  );
}
