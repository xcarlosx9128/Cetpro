import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";
import { ChevronDown, FileCheck2, Search } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DocumentStatusBadge } from "@/components/badge";
import { CertificadoBatchBuilder, type CertificadoBatchItem } from "@/components/certificado-batch-builder";
import {
  DeleteCertificadoModularButton,
  GenerateCertificadoModularForm
} from "@/components/certificado-modular-actions";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StudentPhotoButton } from "@/components/student-photo-button";
import { CERTIFICADO_DELETE_WINDOW_MS } from "@/lib/certificados-modulares";
import { formatDate, fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const errorMessages: Record<string, string> = {
  "ciclo-activo": "El ciclo academico aun no ha finalizado.",
  "notas-incompletas": "El estudiante aun no tiene todas las notas del modulo.",
  "modulo-sin-unidades": "El modulo no tiene unidades didacticas configuradas.",
  "sin-estudiantes-listos": "No hay estudiantes con todas las notas completas para generar certificados.",
  "plazo-eliminacion-vencido": "El plazo de cinco minutos para eliminar el certificado ya venció.",
  "certificado-no-eliminable": "Solo se puede eliminar un certificado modular mientras continúa en borrador.",
  "foto-invalida": "Selecciona una foto válida en formato JPG o PNG.",
  "foto-muy-grande": "La foto supera el tamaño máximo permitido de 5 MB."
};

function normalized(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export default async function CertificadosModularesPage({ searchParams }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();

  const params = (await searchParams) ?? {};
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const error = typeof params.error === "string" ? params.error : "";
  const generado = typeof params.generado === "string" ? params.generado : "";
  const existente = typeof params.existente === "string" ? params.existente : "";
  const now = new Date();

  const grupos = await prisma.cicloProgramaGrupo.findMany({
    where: {
      cicloProgramaEstudio: {
        estado: true,
        cicloAcademico: {
          cetproId: user.cetproId
        }
      }
    },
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
                    where: { estado: true },
                    orderBy: { orden: "asc" }
                  }
                },
                orderBy: { numeroModulo: "asc" }
              }
            }
          }
        }
      },
      matriculas: {
        where: {
          estado: true,
          estudiante: {
            estado: true
          }
        },
        include: {
          estudiante: {
            include: {
              calificaciones: true,
              documentos: {
                where: {
                  tipo: TipoDocumento.CERTIFICADO,
                  estado: { not: EstadoDocumento.ANULADO }
                },
                select: {
                  id: true,
                  numeroDocumento: true,
                  planEstudioModuloId: true,
                  estado: true,
                  createdAt: true
                }
              }
            }
          }
        },
        orderBy: [{ estudiante: { apellidos: "asc" } }, { estudiante: { nombres: "asc" } }]
      }
    },
    orderBy: [
      { cicloProgramaEstudio: { cicloAcademico: { fechaFin: "desc" } } },
      { cicloProgramaEstudio: { planEstudio: { nombrePrograma: "asc" } } },
      { numeroModulo: "asc" },
      { numeroGrupo: "asc" }
    ]
  });

  const modules = grupos
    .map((grupo) => {
      const apertura = grupo.cicloProgramaEstudio;
      const modulo = apertura.planEstudio.modulos.find((item) => item.numeroModulo === grupo.numeroModulo) ?? null;
      const unidades = modulo?.unidades ?? [];
      const unidadIds = new Set(unidades.map((unidad) => unidad.id));
      const cicloFinalizado = apertura.cicloAcademico.fechaFin <= now;
      const allStudents = grupo.matriculas.map((matricula) => {
        const estudiante = matricula.estudiante;
        const notas = estudiante.calificaciones.filter(
          (nota) =>
            nota.cicloProgramaGrupoId === grupo.id &&
            unidadIds.has(nota.planEstudioModuloUnidadId) &&
            nota.calificacion !== null
        );
        const completado = unidades.length > 0 && notas.length === unidades.length;
        const documento = modulo
          ? estudiante.documentos.find((item) => item.planEstudioModuloId === modulo.id)
          : null;
        const promedio = completado
          ? Math.round((notas.reduce((sum, nota) => sum + (nota.calificacion ?? 0), 0) / unidades.length) * 10) / 10
          : null;

        return {
          estudiante,
          notasRegistradas: notas.length,
          completado,
          documento,
          promedio
        };
      });
      const query = normalized(q);
      const students = query
        ? allStudents.filter((row) => normalized(
            `${row.estudiante.dni} ${row.estudiante.nombres} ${row.estudiante.apellidos}`
          ).includes(query))
        : allStudents;
      const completedCount = students.filter((student) => student.completado).length;
      const generatedCount = students.filter((student) => student.documento).length;

      return {
        grupo,
        apertura,
        modulo,
        unidades,
        cicloFinalizado,
        allStudents,
        students,
        completedCount,
        generatedCount
      };
    })
    .filter((module) => module.allStudents.length > 0);

  const visibleModules = modules.filter((module) => module.students.length > 0);

  const cycles = Array.from(
    visibleModules
      .reduce((cycleMap, module) => {
        const ciclo = module.apertura.cicloAcademico;
        const cycleKey = ciclo.id;
        const cycleEntry = cycleMap.get(cycleKey) ?? {
          ciclo,
          programs: new Map<string, { apertura: typeof module.apertura; modules: typeof visibleModules }>()
        };
        const programKey = module.apertura.id;
        const programEntry = cycleEntry.programs.get(programKey) ?? {
          apertura: module.apertura,
          modules: []
        };
        programEntry.modules.push(module);
        cycleEntry.programs.set(programKey, programEntry);
        cycleMap.set(cycleKey, cycleEntry);
        return cycleMap;
      }, new Map<string, { ciclo: (typeof visibleModules)[number]["apertura"]["cicloAcademico"]; programs: Map<string, { apertura: (typeof visibleModules)[number]["apertura"]; modules: typeof visibleModules }> }>())
      .values()
  ).map((cycle) => ({
    ...cycle,
    programs: Array.from(cycle.programs.values())
  }));

  const batchItems: CertificadoBatchItem[] = modules.flatMap((module) => {
    const modulo = module.modulo;
    if (!module.cicloFinalizado || !modulo) return [];
    return module.allStudents
      .filter((row) => row.completado)
      .map((row) => ({
        key: `${module.grupo.id}:${row.estudiante.id}`,
        estudianteId: row.estudiante.id,
        grupoId: module.grupo.id,
        estudiante: fullName(row.estudiante),
        dni: row.estudiante.dni,
        cicloId: module.apertura.cicloAcademico.id,
        ciclo: module.apertura.cicloAcademico.nombre,
        programa: module.apertura.planEstudio.nombrePrograma,
        modulo: `M${module.grupo.numeroModulo} - ${modulo.nombreModulo}`,
        generado: Boolean(row.documento)
      }));
  });

  return (
    <>
      <PageHeader
        title="Certificados modulares"
        description="Organizados por ciclo academico, programa de estudios y modulo terminado."
        action={
          <Link href="/director/documentos" className="btn-secondary">
            <FileCheck2 className="h-4 w-4" />
            Ver titulos
          </Link>
        }
      />

      {error && errorMessages[error] ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {errorMessages[error]}
        </div>
      ) : null}
      {generado ? (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
          Certificado modular generado en borrador. Puedes eliminarlo durante los próximos cinco minutos.
        </div>
      ) : null}
      {existente ? (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-700">
          Ese certificado modular ya existe para el estudiante y modulo.
        </div>
      ) : null}

      <form className="mb-4 grid gap-2 md:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
          <input name="q" defaultValue={q} className="input pl-9" placeholder="Buscar por estudiante o DNI" />
        </div>
        <button className="btn-secondary" type="submit">Filtrar</button>
      </form>

      <CertificadoBatchBuilder items={batchItems} />

      {cycles.length ? (
        <div className="space-y-6">
          {cycles.map((cycle) => (
            <details
              key={cycle.ciclo.id}
              className="group/cycle overflow-hidden rounded-lg border border-ink-100 bg-white shadow-soft"
              open={Boolean(q || generado || existente)}
            >
              <summary className="flex cursor-pointer list-none flex-wrap items-start justify-between gap-3 p-5 transition-colors hover:bg-ink-50 [&::-webkit-details-marker]:hidden">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-normal text-ink-500">Ciclo academico</p>
                  <h2 className="text-xl font-bold text-ink-900">{cycle.ciclo.nombre}</h2>
                  <p className="text-sm text-ink-500">
                    {formatDate(cycle.ciclo.fechaInicio)} - {formatDate(cycle.ciclo.fechaFin)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <span className={`inline-flex rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ${
                    cycle.ciclo.fechaFin <= now
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-amber-50 text-amber-700 ring-amber-200"
                  }`}>
                    {cycle.ciclo.fechaFin <= now ? "Terminado" : "En curso"}
                  </span>
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-brand-700">
                    Ver programas
                    <ChevronDown className="h-5 w-5 transition-transform group-open/cycle:rotate-180" aria-hidden="true" />
                  </span>
                </div>
              </summary>

              <div className="border-t border-ink-100 bg-ink-50/50 px-5 py-3">
                <p className="text-sm font-semibold text-ink-600">
                  {cycle.programs.length} {cycle.programs.length === 1 ? "programa de estudios" : "programas de estudios"}
                </p>
              </div>

              <div className="space-y-5 p-5">
                {cycle.programs.map((program) => (
                  <div key={program.apertura.id} className="space-y-3">
                    <div>
                      <p className="font-mono text-xs font-semibold text-ink-500">
                        {program.apertura.planEstudio.codigoProgramaCnof}
                      </p>
                      <h3 className="text-lg font-bold text-ink-900">{program.apertura.planEstudio.nombrePrograma}</h3>
                    </div>

                    <div className="space-y-4">
                      {program.modules.map((module) => {
                        const pendingCount = module.students.length - module.completedCount;
                        const containsGenerated = Boolean(
                          generado && module.students.some((student) => student.documento?.id === generado)
                        );

                        return (
                          <details
                            key={module.grupo.id}
                            className="group/module overflow-hidden rounded-lg border border-ink-100 bg-white"
                            open={Boolean(q || containsGenerated)}
                          >
                            <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4 transition-colors hover:bg-ink-50 [&::-webkit-details-marker]:hidden">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h4 className="font-bold text-ink-900">
                                    M{module.grupo.numeroModulo}
                                    {module.grupo.numeroGrupo ? ` - Grupo ${module.grupo.numeroGrupo}` : ""}
                                  </h4>
                                  {module.modulo ? (
                                    <span className="rounded-md bg-ink-100 px-2 py-1 text-xs font-semibold text-ink-600">
                                      {module.unidades.length} unidades didacticas
                                    </span>
                                  ) : null}
                                </div>
                                {module.modulo ? (
                                  <p className="mt-1 text-sm text-ink-600">{module.modulo.nombreModulo}</p>
                                ) : (
                                  <p className="mt-1 text-sm font-semibold text-red-600">Modulo no configurado</p>
                                )}
                                <p className="mt-1 text-xs text-ink-500">
                                  {module.completedCount} completos, {pendingCount} pendientes, {module.generatedCount} certificados generados
                                </p>
                              </div>

                              <span className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-brand-700">
                                Ver estudiantes
                                <ChevronDown className="h-5 w-5 transition-transform group-open/module:rotate-180" aria-hidden="true" />
                              </span>
                            </summary>

                            <div className="border-t border-ink-100 bg-ink-50/50 px-4 py-3">
                              <p className="text-sm font-semibold text-ink-600">
                                {module.students.length} {module.students.length === 1 ? "estudiante" : "estudiantes"} en este grupo
                              </p>
                            </div>

                            <div className="table-wrap">
                              <table className="table">
                                <thead>
                                  <tr>
                                    <th>Estudiante</th>
                                    <th>Notas</th>
                                    <th>Promedio</th>
                                    <th>Estado</th>
                                    <th>Accion</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {module.students.map((row) => {
                                    const ready = module.cicloFinalizado && row.completado && module.modulo && !row.documento;
                                    const canDelete = Boolean(
                                      row.documento &&
                                      row.documento.estado === EstadoDocumento.BORRADOR &&
                                      row.documento.createdAt.getTime() + CERTIFICADO_DELETE_WINDOW_MS > now.getTime()
                                    );
                                    const status = row.documento
                                      ? "Generado"
                                      : !module.cicloFinalizado
                                        ? "Ciclo en curso"
                                        : row.completado
                                          ? "Listo"
                                          : "Notas pendientes";

                                    return (
                                      <tr key={`${module.grupo.id}-${row.estudiante.id}`}>
                                        <td>
                                          <p className="font-medium text-ink-900">{fullName(row.estudiante)}</p>
                                          <p className="font-mono text-xs text-ink-500">DNI {row.estudiante.dni}</p>
                                        </td>
                                        <td>{row.notasRegistradas}/{module.unidades.length}</td>
                                        <td>{row.promedio ?? "-"}</td>
                                        <td>
                                          {row.documento ? (
                                            <div className="space-y-1">
                                              <DocumentStatusBadge estado={row.documento.estado} />
                                              <p className="text-[10px] font-semibold uppercase tracking-normal text-ink-400">
                                                Codigo de Registro Institucional
                                              </p>
                                              <p className="font-mono text-xs text-ink-500">{row.documento.numeroDocumento}</p>
                                            </div>
                                          ) : (
                                            <span className="inline-flex rounded-md bg-ink-100 px-2 py-1 text-xs font-semibold text-ink-600 ring-1 ring-ink-200">
                                              {status}
                                            </span>
                                          )}
                                        </td>
                                        <td>
                                          {row.documento ? (
                                            <div className="flex flex-wrap gap-2">
                                              <Link href={`/director/documentos?q=${encodeURIComponent(row.documento.numeroDocumento)}`} className="btn-secondary">
                                                Ver
                                              </Link>
                                              <Link href={`/director/certificados-modulares/${row.documento.id}/docx`} className="btn-secondary">
                                                Descargar DOCX
                                              </Link>
                                              <StudentPhotoButton
                                                estudianteId={row.estudiante.id}
                                                estudianteNombre={fullName(row.estudiante)}
                                                fotoUrl={row.estudiante.fotoUrl}
                                                returnTo="/director/certificados-modulares"
                                              />
                                              {canDelete ? (
                                                <DeleteCertificadoModularButton
                                                  documentoId={row.documento.id}
                                                  createdAt={row.documento.createdAt.toISOString()}
                                                  estudianteNombre={fullName(row.estudiante)}
                                                />
                                              ) : null}
                                            </div>
                                          ) : ready ? (
                                            <GenerateCertificadoModularForm
                                              estudianteId={row.estudiante.id}
                                              grupoId={module.grupo.id}
                                              estudianteNombre={fullName(row.estudiante)}
                                            />
                                          ) : (
                                            <span className="text-xs font-semibold text-ink-400">No disponible</span>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </details>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Sin estudiantes para certificados modulares"
          description="Cuando existan ciclos, modulos y estudiantes asignados, apareceran aqui."
        />
      )}
    </>
  );
}
