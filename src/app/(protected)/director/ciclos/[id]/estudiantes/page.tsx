import { Rol } from "@prisma/client";
import { FileUp, Save, UserMinus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/empty-state";
import { MatriculaFields, type MatriculaAperturaOption } from "@/components/matricula-fields";
import { PageHeader } from "@/components/page-header";
import { fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createEstudiante, importEstudiantesExcel, removeEstudianteCurso } from "@/server/actions/director";

type Props = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function MatriculaCicloPage({ params, searchParams }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const { id } = await params;
  const query = (await searchParams) ?? {};

  const ciclo = await prisma.cicloAcademico.findFirst({
    where: { id, cetproId: user.cetproId },
    include: {
      programas: {
        include: {
          grupos: {
            include: {
              docente: {
                select: {
                  nombres: true,
                  apellidos: true
                }
              }
            },
            orderBy: { numeroGrupo: "asc" }
          },
          planEstudio: true,
          matriculas: {
            where: { estado: true },
            include: {
              estudiante: true
            },
            orderBy: [{ numeroGrupo: "asc" }, { estudiante: { apellidos: "asc" } }, { estudiante: { nombres: "asc" } }]
          }
        },
        orderBy: { codigoProgramaCnof: "asc" }
      }
    }
  });

  if (!ciclo) notFound();

  const aperturas: MatriculaAperturaOption[] = ciclo.programas.map((programa) => ({
    id: programa.id,
    label: `${programa.planEstudio.codigoProgramaCnof} - ${programa.planEstudio.nombrePrograma}`,
    grupos: programa.grupos.length
      ? programa.grupos
      : Array.from({ length: programa.cantidadGrupos }, (_, index) => ({ numeroGrupo: index + 1, numeroModulo: 1, docente: null }))
  }));
  const returnTo = `/director/ciclos/${ciclo.id}/estudiantes`;
  const importados = typeof query.importados === "string" ? query.importados : null;
  const omitidos = typeof query.omitidos === "string" ? query.omitidos : null;
  const omitidosModuloRepetido = typeof query.omitidosModuloRepetido === "string" ? query.omitidosModuloRepetido : null;
  const error = typeof query.error === "string" ? query.error : null;

  return (
    <>
      <PageHeader
        title={`Matricula ${ciclo.nombre}`}
        description="Asigna estudiantes a los cursos aperturados y a su grupo."
        action={<Link href="/director/ciclos" className="btn-secondary">Volver a ciclos</Link>}
      />

      {importados || error ? (
        <div className={`mb-4 rounded-lg border p-3 text-sm ${error ? "border-red-100 bg-red-50 text-red-700" : "border-brand-100 bg-brand-50 text-brand-700"}`}>
          {error === "modulo-aprobado"
            ? "No se puede matricular al estudiante porque ya aprobo ese mismo modulo en otro ciclo."
            : error === "modulo-matriculado"
              ? "El estudiante ya tiene una matricula vigente en ese mismo modulo."
            : error
              ? "No se pudo leer el archivo seleccionado."
              : `Importados: ${importados}. Omitidos: ${omitidos ?? 0}${omitidosModuloRepetido && omitidosModuloRepetido !== "0" ? `, por modulo ya aprobado o vigente: ${omitidosModuloRepetido}` : ""}.`}
        </div>
      ) : null}

      {aperturas.length ? (
        <div className="grid gap-5 xl:grid-cols-2">
          <section className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
            <h2 className="text-base font-semibold text-ink-900">Agregar estudiante</h2>
            <form action={createEstudiante} encType="multipart/form-data" className="mt-4 grid gap-4 md:grid-cols-2">
              <input type="hidden" name="returnTo" value={returnTo} />
              <MatriculaFields aperturas={aperturas} />
              <div>
                <label className="label">DNI</label>
                <input name="dni" className="input mt-1" maxLength={8} required />
              </div>
              <div>
                <label className="label">Nombres</label>
                <input name="nombres" className="input mt-1" required />
              </div>
              <div>
                <label className="label">Apellidos</label>
                <input name="apellidos" className="input mt-1" required />
              </div>
              <div>
                <label className="label">Fecha de nacimiento</label>
                <input name="fechaNacimiento" type="date" className="input mt-1" />
              </div>
              <div className="md:col-span-2">
                <label className="label">Foto del estudiante</label>
                <input name="foto" type="file" accept="image/png,image/jpeg,image/webp" className="input mt-1" />
                <p className="mt-1 text-xs text-ink-500">Opcional. Formatos: JPG, PNG o WEBP.</p>
              </div>
              <div className="md:col-span-2">
                <button className="btn-primary" type="submit">
                  <Save className="h-4 w-4" />
                  Agregar
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
            <h2 className="text-base font-semibold text-ink-900">Subir Excel</h2>
            <form action={importEstudiantesExcel} encType="multipart/form-data" className="mt-4 grid gap-4 md:grid-cols-2">
              <MatriculaFields aperturas={aperturas} />
              <div className="md:col-span-2">
                <label className="label">Archivo</label>
                <input name="archivo" type="file" accept=".xlsx,.xls,.csv" className="input mt-1" required />
              </div>
              <div className="md:col-span-2 grid gap-2 rounded-md bg-ink-50 p-3 text-xs font-semibold text-ink-500 sm:grid-cols-5">
                <span>DNI</span>
                <span>Nombres</span>
                <span>Apellidos</span>
                <span>Fecha nacimiento</span>
                <span>Foto URL</span>
              </div>
              <div className="md:col-span-2">
                <button className="btn-primary" type="submit">
                  <FileUp className="h-4 w-4" />
                  Importar
                </button>
              </div>
            </form>
          </section>
        </div>
      ) : (
        <EmptyState title="Sin cursos aperturados" description="Configura cursos en este ciclo antes de matricular estudiantes." />
      )}

      <section className="mt-6">
        <h2 className="mb-3 text-base font-semibold text-ink-900">Estudiantes por curso y grupo</h2>
        <div className="space-y-4">
          {ciclo.programas.map((programa) => (
            <article key={programa.id} className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-semibold text-ink-900">{programa.planEstudio.nombrePrograma}</h3>
                  <p className="font-mono text-xs font-semibold text-ink-500">{programa.planEstudio.codigoProgramaCnof}</p>
                </div>
                <p className="text-sm font-semibold text-ink-500">
                  {programa.matriculas.length} estudiantes / {programa.grupos.length || programa.cantidadGrupos} grupos
                </p>
              </div>
              {programa.matriculas.length ? (
                <div className="mt-3 overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Grupo</th>
                        <th>Modulo</th>
                        <th>Profesor</th>
                        <th>Estudiante</th>
                        <th>DNI</th>
                        <th>Accion</th>
                      </tr>
                    </thead>
                    <tbody>
                      {programa.matriculas.map((matricula) => {
                        const estudiante = matricula.estudiante;
                        const grupo = programa.grupos.find((item) => item.id === matricula.cicloProgramaGrupoId);
                        return (
                          <tr key={matricula.id}>
                            <td>Grupo {matricula.numeroGrupo}</td>
                            <td>M{grupo?.numeroModulo ?? 1}</td>
                            <td>{grupo?.docente ? `${grupo.docente.apellidos}, ${grupo.docente.nombres}` : "Sin profesor"}</td>
                            <td className="font-medium text-ink-900">{fullName(estudiante)}</td>
                            <td>{estudiante.dni}</td>
                            <td>
                              <div className="flex flex-wrap gap-2">
                                <Link href={`/director/estudiantes/${estudiante.id}`} className="btn-secondary">Detalle</Link>
                                <form action={removeEstudianteCurso}>
                                  <input type="hidden" name="id" value={estudiante.id} />
                                  <input type="hidden" name="matriculaId" value={matricula.id} />
                                  <input type="hidden" name="returnTo" value={returnTo} />
                                  <button className="btn-danger" type="submit" title="Quitar estudiante de este curso">
                                    <UserMinus className="h-4 w-4" />
                                    Quitar
                                  </button>
                                </form>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="mt-3 rounded-md bg-ink-50 p-3 text-sm text-ink-500">Sin estudiantes asignados.</p>
              )}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
