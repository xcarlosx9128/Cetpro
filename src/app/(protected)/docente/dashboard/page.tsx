import { EstadoSolicitudMatricula, Rol } from "@prisma/client";
import { BookOpenCheck, ClipboardCheck, GraduationCap, UsersRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StatCard } from "@/components/stat-card";
import { fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function DocenteDashboardPage() {
  const user = await requireUser([Rol.DOCENTE]);
  if (!user.cetproId) notFound();

  const gruposWhere = {
    docenteId: user.id,
    cicloProgramaEstudio: {
      estado: true,
      cicloAcademico: {
        cetproId: user.cetproId,
        estado: true
      }
    }
  };
  const estudiantesWhere = {
    estado: true,
    estudiante: {
      cetproId: user.cetproId,
      estado: true
    },
    cicloProgramaGrupo: {
      docenteId: user.id,
      cicloProgramaEstudio: {
        cicloAcademico: {
          cetproId: user.cetproId,
          estado: true
        }
      }
    }
  };

  const [cetpro, grupos, estudiantesCount, estudiantes] = await Promise.all([
    prisma.cetpro.findUnique({
      where: { id: user.cetproId },
      include: { ugel: true }
    }),
    prisma.cicloProgramaGrupo.findMany({
      where: gruposWhere,
      include: {
        cicloProgramaEstudio: {
          include: {
            cicloAcademico: true,
            planEstudio: {
              include: {
                modulos: {
                  where: { estado: true },
                  include: {
                    unidades: {
                      where: { estado: true }
                    }
                  }
                }
              }
            }
          }
        },
        _count: {
          select: {
            matriculas: {
              where: { estado: true }
            },
            solicitudesMatricula: {
              where: {
                solicitadoPorId: user.id,
                estado: EstadoSolicitudMatricula.PENDIENTE
              }
            }
          }
        }
      },
      orderBy: [{ numeroGrupo: "asc" }]
    }),
    prisma.estudianteMatricula.count({ where: estudiantesWhere }),
    prisma.estudianteMatricula.findMany({
      where: estudiantesWhere,
      include: {
        estudiante: {
          include: {
            planEstudio: true
          }
        },
        cicloProgramaGrupo: true
      },
      orderBy: [{ updatedAt: "desc" }],
      take: 10
    })
  ]);

  if (!cetpro) notFound();
  const solicitudesPendientes = grupos.reduce((total, grupo) => total + grupo._count.solicitudesMatricula, 0);

  return (
    <>
      <PageHeader
        title="Panel docente"
        description={`${cetpro.nombre} / ${cetpro.ugel.nombre}`}
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Modulos asignados" value={grupos.length} icon={GraduationCap} />
        <StatCard label="Estudiantes asignados" value={estudiantesCount} icon={UsersRound} tone="blue" />
        <StatCard label="Solicitudes pendientes" value={solicitudesPendientes} icon={ClipboardCheck} />
        <StatCard label="CETPRO asignado" value={1} icon={BookOpenCheck} />
      </div>

      <section className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <h2 className="mb-4 text-base font-semibold text-ink-900">Mis modulos asignados</h2>
        {grupos.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Ciclo</th>
                  <th>Programa de estudios</th>
                  <th>Modulo</th>
                  <th>Unidades didacticas</th>
                  <th>Numero de estudiantes</th>
                  <th>Solicitudes pendientes</th>
                  <th>Accion</th>
                </tr>
              </thead>
              <tbody>
                {grupos.map((grupo) => {
                  const modulo = grupo.cicloProgramaEstudio.planEstudio.modulos.find((item) => item.numeroModulo === grupo.numeroModulo);
                  return (
                    <tr key={grupo.id}>
                      <td>{grupo.cicloProgramaEstudio.cicloAcademico.nombre}</td>
                      <td>
                        <p className="font-mono text-xs font-semibold text-ink-500">{grupo.cicloProgramaEstudio.planEstudio.codigoProgramaCnof}</p>
                        <p className="font-medium text-ink-900">{grupo.cicloProgramaEstudio.planEstudio.nombrePrograma}</p>
                      </td>
                      <td>
                        <p>M{grupo.numeroModulo}</p>
                        {modulo ? <p className="text-xs text-ink-500">{modulo.nombreModulo}</p> : null}
                      </td>
                      <td>{modulo?.unidades.length ?? 0}</td>
                      <td>{grupo._count.matriculas}</td>
                      <td>
                        <span className={`inline-flex min-w-8 items-center justify-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${grupo._count.solicitudesMatricula ? "bg-amber-50 text-amber-700 ring-amber-200" : "bg-ink-50 text-ink-500 ring-ink-200"}`}>
                          {grupo._count.solicitudesMatricula}
                        </span>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-2">
                          <Link href={`/docente/grupos/${grupo.id}/matriculas`} className="btn-primary">Matriculas</Link>
                          <Link href={`/docente/grupos/${grupo.id}/notas`} className="btn-secondary">Notas</Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Sin modulos asignados" />
        )}
      </section>

      <section className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <h2 className="mb-4 text-base font-semibold text-ink-900">Estudiantes recientes</h2>
        {estudiantes.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Estudiante</th>
                  <th>DNI</th>
                  <th>Codigo CNOF</th>
                  <th>Grupo</th>
                  <th>Programa</th>
                </tr>
              </thead>
              <tbody>
                {estudiantes.map((matricula) => (
                  <tr key={matricula.id}>
                    <td className="font-medium text-ink-900">{fullName(matricula.estudiante)}</td>
                    <td>{matricula.estudiante.dni}</td>
                    <td className="font-mono text-sm font-semibold text-ink-700">{matricula.estudiante.planEstudio.codigoProgramaCnof}</td>
                    <td>
                      Grupo {matricula.numeroGrupo}
                      {matricula.cicloProgramaGrupo ? ` / M${matricula.cicloProgramaGrupo.numeroModulo}` : ""}
                    </td>
                    <td>{matricula.estudiante.planEstudio.nombrePrograma}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Sin estudiantes asignados" />
        )}
      </section>
    </>
  );
}
