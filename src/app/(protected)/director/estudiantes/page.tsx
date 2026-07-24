import { EstadoSolicitudMatricula, Rol } from "@prisma/client";
import { Plus, QrCode, Search, UserCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DirectorEstudiantesPage({ searchParams }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const params = (await searchParams) ?? {};
  const q = typeof params.q === "string" ? params.q.trim() : "";

  const [estudiantes, solicitudesPendientes] = await Promise.all([
    prisma.estudiante.findMany({
      where: {
        cetproId: user.cetproId,
        ...(q
          ? {
              OR: [
                { dni: { contains: q } },
                { nombres: { contains: q, mode: "insensitive" } },
                { apellidos: { contains: q, mode: "insensitive" } },
                { planEstudio: { codigoProgramaCnof: { contains: q, mode: "insensitive" } } },
                { planEstudio: { nombrePrograma: { contains: q, mode: "insensitive" } } }
              ]
            }
          : {})
      },
      include: {
        planEstudio: true,
        cicloProgramaEstudio: {
          include: { cicloAcademico: true }
        },
        cicloProgramaGrupo: {
          include: {
            docente: {
              select: {
                nombres: true,
                apellidos: true
              }
            }
          }
        },
        _count: { select: { documentos: true } }
      },
      orderBy: [{ apellidos: "asc" }, { nombres: "asc" }]
    }),
    prisma.solicitudMatricula.count({
      where: {
        cetproId: user.cetproId,
        estado: EstadoSolicitudMatricula.PENDIENTE
      }
    })
  ]);

  return (
    <>
      <PageHeader
        title="Estudiantes"
        description="Registro y busqueda de estudiantes del CETPRO."
        action={(
          <div className="flex flex-wrap gap-2">
            <Link href="/director/matriculas" className="btn-secondary">
              <UserCheck className="h-4 w-4" />
              Validar matrículas{solicitudesPendientes ? ` (${solicitudesPendientes})` : ""}
            </Link>
            <Link href="/director/estudiantes/nuevo" className="btn-primary">
              <Plus className="h-4 w-4" />
              Nuevo
            </Link>
          </div>
        )}
      />

      <form className="mb-4 flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
          <input name="q" defaultValue={q} className="input pl-9" placeholder="Buscar por DNI, nombres o apellidos" />
        </div>
        <button className="btn-secondary" type="submit">Buscar</button>
      </form>

      {estudiantes.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Estudiante</th>
                <th>DNI</th>
                <th>Programa</th>
                <th>Grupo</th>
                <th>Documentos</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {estudiantes.map((estudiante) => (
                <tr key={estudiante.id}>
                  <td className="font-medium text-ink-900">{fullName(estudiante)}</td>
                  <td>{estudiante.dni}</td>
                  <td>
                    <p className="font-mono text-xs font-semibold text-ink-500">{estudiante.planEstudio.codigoProgramaCnof}</p>
                    <p>{estudiante.planEstudio.nombrePrograma}</p>
                  </td>
                  <td>
                    <p>{estudiante.cicloProgramaEstudio?.cicloAcademico.nombre ?? "Sin ciclo"}</p>
                    <p className="text-xs font-semibold text-ink-500">
                      Grupo {estudiante.numeroGrupo}
                      {estudiante.cicloProgramaGrupo ? ` / M${estudiante.cicloProgramaGrupo.numeroModulo}` : ""}
                    </p>
                    {estudiante.cicloProgramaGrupo?.docente ? (
                      <p className="text-xs text-ink-500">
                        {estudiante.cicloProgramaGrupo.docente.apellidos}, {estudiante.cicloProgramaGrupo.docente.nombres}
                      </p>
                    ) : null}
                  </td>
                  <td>{estudiante._count.documentos}</td>
                  <td><StatusBadge active={estudiante.estado} /></td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/director/estudiantes/${estudiante.id}`} className="btn-secondary">Detalle</Link>
                      <Link href={`/director/qr/${estudiante.id}`} className="btn-secondary" title="Generar QR">
                        <QrCode className="h-4 w-4" />
                        QR
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin estudiantes" description="Registra estudiantes o ajusta el criterio de busqueda." />
      )}
    </>
  );
}
