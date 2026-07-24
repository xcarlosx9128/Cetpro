import { EstadoSolicitudMatricula, Rol } from "@prisma/client";
import { Award, CalendarRange, ClipboardCheck, FileCheck2, Plus, QrCode, UsersRound } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { prisma } from "@/lib/prisma";
import { getDashboardStats } from "@/lib/stats";
import { requireUser } from "@/lib/session";

export default async function DirectorDashboardPage() {
  const user = await requireUser([Rol.DIRECTOR]);
  const [stats, solicitudesPendientes] = await Promise.all([
    getDashboardStats(user),
    prisma.solicitudMatricula.count({
      where: {
        cetproId: user.cetproId ?? "",
        estado: EstadoSolicitudMatricula.PENDIENTE
      }
    })
  ]);

  return (
    <>
      <PageHeader
        title="Dashboard del CETPRO"
        description="Indicadores operativos filtrados automaticamente al CETPRO del director."
        action={
          <>
            <Link href="/director/estudiantes/nuevo" className="btn-primary">
              <Plus className="h-4 w-4" />
              Estudiante
            </Link>
            <Link href="/director/documentos" className="btn-secondary">
              <QrCode className="h-4 w-4" />
              Titulos
            </Link>
            <Link href="/director/certificados-modulares" className="btn-secondary">
              <FileCheck2 className="h-4 w-4" />
              Cert. modulares
            </Link>
            <Link href="/director/ciclos" className="btn-secondary">
              <CalendarRange className="h-4 w-4" />
              Ciclo academico
            </Link>
          </>
        }
      />
      <section className={`mb-6 flex flex-col gap-4 rounded-xl border p-5 shadow-card sm:flex-row sm:items-center sm:justify-between ${
        solicitudesPendientes
          ? "border-amber-200 bg-amber-50/80"
          : "border-ink-200 bg-white"
      }`}>
        <div className="flex items-start gap-4">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${
            solicitudesPendientes
              ? "bg-amber-100 text-amber-700 ring-amber-200"
              : "bg-ink-50 text-ink-500 ring-ink-200"
          }`}>
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-normal text-ink-500">Validacion de matriculas</p>
            <h2 className="mt-1 text-lg font-bold text-ink-900">
              {solicitudesPendientes
                ? `${solicitudesPendientes} ${solicitudesPendientes === 1 ? "solicitud pendiente" : "solicitudes pendientes"}`
                : "No hay solicitudes pendientes"}
            </h2>
            <p className="mt-1 text-sm leading-6 text-ink-600">
              {solicitudesPendientes
                ? "Revisa los estudiantes enviados por los docentes antes de incorporarlos a sus grupos."
                : "Puedes consultar el historial de solicitudes aprobadas y rechazadas."}
            </p>
          </div>
        </div>
        <Link href="/director/matriculas" className={solicitudesPendientes ? "btn-primary shrink-0" : "btn-secondary shrink-0"}>
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          {solicitudesPendientes ? "Revisar solicitudes" : "Ver historial"}
        </Link>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total estudiantes" value={stats.totalEstudiantes} icon={UsersRound} tone="blue" />
        <StatCard label="Certificados modulares" value={stats.totalCertificados} icon={FileCheck2} />
        <StatCard label="Certificados tecnicos" value={stats.certificadosTecnicos} icon={Award} tone="blue" />
        <StatCard label="Certificados auxiliares tecnicos" value={stats.certificadosAuxiliaresTecnicos} icon={Award} />
      </div>
    </>
  );
}
