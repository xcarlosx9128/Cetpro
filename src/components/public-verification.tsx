import { BadgeCheck, FileCheck2, QrCode } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { PublicSearchForm } from "@/components/public-search-form";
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
  programaEstudio: { nombre: string };
  documentos: Array<{
    id: string;
    tipo: keyof typeof tipoDocumentoLabels;
    numeroDocumento: string;
    nombrePrograma: string;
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
    <header className="border-b border-ink-100 bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-5">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-600 text-white">
            <QrCode className="h-6 w-6" />
          </span>
          <span>
            <span className="block text-xs font-semibold uppercase tracking-normal text-brand-700">Verificacion publica</span>
            <span className="block text-xl font-bold text-ink-900">CETPRO QR</span>
          </span>
        </Link>
        <Link href="/login" className="btn-secondary hidden sm:inline-flex">Acceso institucional</Link>
      </div>
    </header>
  );
}

export function PublicStudentResult({ estudiante }: { estudiante: PublicStudent }) {
  const verificationPath = `/verificar/${estudiante.publicToken}`;
  const qrSrc = `/api/public-qr/${estudiante.publicToken}`;
  const publicUrl = publicStudentUrl(estudiante.publicToken);

  return (
    <>
      <div className="rounded-lg border border-ink-100 bg-white p-5 shadow-soft">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-700">
              <BadgeCheck className="h-5 w-5" />
              <span className="text-sm font-semibold">Registro encontrado</span>
            </div>
            <h2 className="mt-3 text-2xl font-bold text-ink-900">{fullName(estudiante)}</h2>
            <p className="mt-1 text-sm text-ink-500">DNI {maskDni(estudiante.dni)}</p>
          </div>
          <div className="rounded-md bg-ink-50 p-3 text-sm text-ink-700 md:min-w-80">
            <p className="font-semibold text-ink-900">{estudiante.cetpro.nombre}</p>
            <p>{estudiante.cetpro.ugel.nombre}</p>
            <p>{estudiante.programaEstudio.nombre}</p>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Link href={verificationPath} className="shrink-0" aria-label="Abrir verificacion publica">
            <Image
              src={qrSrc}
              alt="Codigo QR para abrir la verificacion publica"
              width={160}
              height={160}
              unoptimized
              className="h-36 w-36 rounded-md border border-ink-100 bg-white p-2"
            />
          </Link>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold uppercase tracking-normal text-brand-700">QR de acceso publico</h3>
            <p className="mt-1 text-base font-semibold text-ink-900">Escanea para abrir la verificacion</p>
            <p className="mt-2 break-all font-mono text-xs text-ink-500">{publicUrl}</p>
            <Link href={verificationPath} className="btn-secondary mt-3">Abrir enlace</Link>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 text-lg font-bold text-ink-900">Certificados y titulos validados</h2>
        {estudiante.documentos.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Numero</th>
                  <th>Programa</th>
                  <th>Fecha de emision</th>
                  <th>Estado</th>
                  <th>CETPRO emisor</th>
                </tr>
              </thead>
              <tbody>
                {estudiante.documentos.map((documento) => (
                  <tr key={documento.id}>
                    <td>{tipoDocumentoLabels[documento.tipo]}</td>
                    <td className="font-medium text-ink-900">{documento.numeroDocumento}</td>
                    <td>{documento.nombrePrograma}</td>
                    <td>{formatDate(documento.fechaEmision)}</td>
                    <td>
                      <span className="inline-flex rounded-md bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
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
            description="El estudiante existe, pero aun no tiene certificados o titulos validados publicados."
          />
        )}
      </div>

      <p className="mt-6 flex items-start gap-2 rounded-md border border-ink-100 bg-white p-3 text-xs text-ink-500">
        <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        Esta consulta publica muestra solo documentos en estado validado. No expone telefono, correo, direccion ni datos internos.
      </p>
    </>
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
    <main className="min-h-screen bg-ink-50">
      <PublicHeader />
      <section className="mx-auto max-w-5xl px-4 py-8">
        <div className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
          <PublicSearchForm defaultDni={searchDni} />
        </div>
        {children}
      </section>
    </main>
  );
}
