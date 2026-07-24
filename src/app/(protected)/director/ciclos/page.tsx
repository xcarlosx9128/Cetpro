import { Rol } from "@prisma/client";
import { Save, UsersRound } from "lucide-react";
import Link from "next/link";

import { CicloCreateModal } from "@/components/ciclo-create-modal";
import { CicloPlanSelector, type CicloDocenteOption, type CicloPlanOption } from "@/components/ciclo-plan-selector";
import { PageHeader } from "@/components/page-header";
import { formatDate, formatDateInput } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { updateCicloAcademico } from "@/server/actions/director";

export default async function DirectorCiclosPage() {
  const user = await requireUser([Rol.DIRECTOR]);
  const [planesRaw, docentesRaw, ciclos] = await Promise.all([
    prisma.planEstudio.findMany({
      where: { estado: true },
      include: {
        actividad: true
      },
      orderBy: [{ nivelFormacionId: "asc" }, { codigoProgramaCnof: "asc" }]
    }),
    prisma.usuario.findMany({
      where: {
        cetproId: user.cetproId ?? "",
        rol: Rol.DOCENTE
      },
      orderBy: [{ estado: "desc" }, { apellidos: "asc" }, { nombres: "asc" }]
    }),
    prisma.cicloAcademico.findMany({
      where: { cetproId: user.cetproId ?? "" },
      include: {
        programas: {
          include: {
            grupos: {
              orderBy: { numeroGrupo: "asc" }
            },
            planEstudio: {
              include: {
                actividad: true
              }
            }
          },
          orderBy: { codigoProgramaCnof: "asc" }
        }
      },
      orderBy: { fechaInicio: "desc" }
    })
  ]);

  const planes: CicloPlanOption[] = planesRaw.map((plan) => ({
    codigoProgramaCnof: plan.codigoProgramaCnof,
    nivelFormacionId: plan.nivelFormacionId,
    nombrePrograma: plan.nombrePrograma,
    actividadEconomica: plan.actividad.actividadEconomica
  }));
  const docentes: CicloDocenteOption[] = docentesRaw.map((docente) => ({
    id: docente.id,
    dni: docente.dni,
    nombres: docente.nombres,
    apellidos: docente.apellidos,
    estado: docente.estado
  }));

  return (
    <>
      <PageHeader
        title="Ciclo académico"
        description="Configura la duración y los cursos que se aperturan en el ciclo del CETPRO."
        action={<CicloCreateModal planes={planes} docentes={docentes} />}
      />

      <section>
        <h2 className="mb-3 text-base font-semibold text-ink-900">Ciclos configurados</h2>
        {ciclos.length ? (
          <div className="space-y-4">
            {ciclos.map((ciclo) => {
              const selectedGroupConfigs = Object.fromEntries(
                ciclo.programas.map((programa) => [
                  programa.codigoProgramaCnof,
                  programa.grupos.length
                    ? programa.grupos.map((grupo) => ({
                        numeroModulo: grupo.numeroModulo,
                        docenteId: grupo.docenteId
                      }))
                    : Array.from({ length: programa.cantidadGrupos }, () => ({ numeroModulo: 1, docenteId: null }))
                ])
              );
              const totalGrupos = ciclo.programas.reduce((sum, programa) => sum + (programa.grupos.length || programa.cantidadGrupos), 0);
              return (
                <article key={ciclo.id} className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-base font-semibold text-ink-900">{ciclo.nombre}</h3>
                      <p className="text-sm text-ink-500">
                        {formatDate(ciclo.fechaInicio)} - {formatDate(ciclo.fechaFin)} / {ciclo.programas.length} cursos / {totalGrupos} grupos
                      </p>
                    </div>
                    <Link href={`/director/ciclos/${ciclo.id}/estudiantes`} className="btn-secondary">
                      <UsersRound className="h-4 w-4" />
                      Matricula
                    </Link>
                  </div>
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm font-semibold text-brand-700">Editar duracion, cursos y grupos</summary>
                    <form action={updateCicloAcademico} className="mt-4 grid gap-4">
                      <input type="hidden" name="id" value={ciclo.id} />
                      <div className="grid gap-3 md:grid-cols-3">
                        <div>
                          <label className="label">Nombre del ciclo</label>
                          <input name="nombre" defaultValue={ciclo.nombre} className="input mt-1" required />
                        </div>
                        <div>
                          <label className="label">Inicio</label>
                          <input name="fechaInicio" type="date" defaultValue={formatDateInput(ciclo.fechaInicio)} className="input mt-1" required />
                        </div>
                        <div>
                          <label className="label">Fin</label>
                          <input name="fechaFin" type="date" defaultValue={formatDateInput(ciclo.fechaFin)} className="input mt-1" required />
                        </div>
                      </div>
                      <CicloPlanSelector planes={planes} docentes={docentes} selectedGroupConfigs={selectedGroupConfigs} />
                      <button className="btn-primary justify-self-start" type="submit">
                        <Save className="h-4 w-4" />
                        Guardar ciclo
                      </button>
                    </form>
                  </details>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-lg border border-ink-100 bg-white p-4 text-sm text-ink-500 shadow-soft">
            Todavia no hay ciclos academicos configurados para este CETPRO.
          </div>
        )}
      </section>
    </>
  );
}
