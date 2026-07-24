import { Rol } from "@prisma/client";
import { Save } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { saveCalificacionesModulo } from "@/server/actions/docente";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function DocenteGrupoNotasPage({ params }: Props) {
  const user = await requireUser([Rol.DOCENTE]);
  if (!user.cetproId) notFound();
  const { id } = await params;

  const grupo = await prisma.cicloProgramaGrupo.findFirst({
    where: {
      id,
      docenteId: user.id,
      cicloProgramaEstudio: {
        estado: true,
        cicloAcademico: {
          cetproId: user.cetproId,
          estado: true
        }
      }
    },
    include: {
      matriculas: {
        where: {
          estado: true,
          estudiante: { estado: true, cetproId: user.cetproId }
        },
        orderBy: [{ estudiante: { apellidos: "asc" } }, { estudiante: { nombres: "asc" } }],
        include: {
          estudiante: {
            include: {
              calificaciones: {
                where: { cicloProgramaGrupoId: id }
              }
            }
          }
        }
      },
      cicloProgramaEstudio: {
        include: {
          cicloAcademico: true,
          planEstudio: {
            include: {
              modulos: {
                where: { estado: true },
                include: {
                  unidades: {
                    where: { estado: true },
                    orderBy: { orden: "asc" }
                  }
                }
              }
            }
          }
        }
      }
    }
  });

  if (!grupo) notFound();

  const modulo = grupo.cicloProgramaEstudio.planEstudio.modulos.find((item) => item.numeroModulo === grupo.numeroModulo);
  const unidades = modulo?.unidades ?? [];
  const totalCreditos = unidades.reduce((sum, unidad) => sum + unidad.creditos, 0);
  const totalHoras = unidades.reduce((sum, unidad) => sum + unidad.horas, 0);

  return (
    <>
      <PageHeader
        title="Registro de notas"
        description={`${grupo.cicloProgramaEstudio.cicloAcademico.nombre} / ${grupo.cicloProgramaEstudio.planEstudio.nombrePrograma} / Grupo ${grupo.numeroGrupo} / M${grupo.numeroModulo}`}
        action={<Link href="/docente/dashboard" className="btn-secondary">Volver</Link>}
      />

      {modulo ? (
        <section className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
          <p className="font-mono text-xs font-semibold text-ink-500">{grupo.cicloProgramaEstudio.planEstudio.codigoProgramaCnof}</p>
          <h2 className="mt-1 text-base font-semibold text-ink-900">{modulo.nombreModulo}</h2>
          <p className="mt-1 text-sm text-ink-500">
            Auxiliar tecnico / Presencial / {totalCreditos} creditos / {totalHoras} horas
          </p>
        </section>
      ) : (
        <EmptyState title="Modulo sin capacidades configuradas" description="Primero registra las capacidades del modulo en el catalogo." />
      )}

      {modulo && unidades.length && grupo.matriculas.length ? (
        <form action={saveCalificacionesModulo} className="space-y-4">
          <input type="hidden" name="grupoId" value={grupo.id} />
          {unidades.map((unidad) => (
            <section key={unidad.id} className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
              <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_120px_120px]">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-normal text-brand-700">{unidad.unidadCompetencia}</p>
                  <h3 className="mt-2 text-base font-semibold text-ink-900">{unidad.unidadDidactica}</h3>
                  <p className="mt-2 whitespace-pre-line text-sm text-ink-600">{unidad.capacidades}</p>
                </div>
                <div className="rounded-md bg-ink-50 p-3 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-normal text-ink-500">Creditos</p>
                  <p className="mt-1 text-lg font-bold text-ink-900">{unidad.creditos}</p>
                </div>
                <div className="rounded-md bg-ink-50 p-3 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-normal text-ink-500">Horas</p>
                  <p className="mt-1 text-lg font-bold text-ink-900">{unidad.horas}</p>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Estudiante</th>
                      <th>DNI</th>
                      <th>Calificacion</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grupo.matriculas.map((matricula) => {
                      const estudiante = matricula.estudiante;
                      const nota = estudiante.calificaciones.find((item) => item.planEstudioModuloUnidadId === unidad.id);
                      return (
                        <tr key={`${unidad.id}-${estudiante.id}`}>
                          <td className="font-medium text-ink-900">{fullName(estudiante)}</td>
                          <td>{estudiante.dni}</td>
                          <td>
                            <input
                              name={`nota_${estudiante.id}_${unidad.id}`}
                              type="number"
                              min={0}
                              max={20}
                              defaultValue={nota?.calificacion ?? ""}
                              className="input h-9 w-24 px-2 text-center"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
          <button className="btn-primary" type="submit">
            <Save className="h-4 w-4" />
            Guardar notas
          </button>
        </form>
      ) : null}

      {modulo && !grupo.matriculas.length ? (
        <EmptyState title="Sin estudiantes matriculados" description="El director debe asignar estudiantes a este grupo." />
      ) : null}
    </>
  );
}
