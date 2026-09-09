import { Rol } from "@prisma/client";
import { Save } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MatriculaFields, type MatriculaAperturaOption } from "@/components/matricula-fields";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createEstudiante } from "@/server/actions/director";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function NuevoEstudiantePage({ searchParams }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const params = (await searchParams) ?? {};
  const error = typeof params.error === "string" ? params.error : "";
  const aperturas = await prisma.cicloProgramaEstudio.findMany({
    where: {
      estado: true,
      cicloAcademico: { cetproId: user.cetproId, estado: true }
    },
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
      cicloAcademico: true,
      planEstudio: { include: { nivelFormacion: true } }
    },
    orderBy: [{ cicloAcademico: { fechaInicio: "desc" } }, { codigoProgramaCnof: "asc" }]
  });
  const aperturaOptions: MatriculaAperturaOption[] = aperturas.map((apertura) => ({
    id: apertura.id,
    label: `${apertura.cicloAcademico.nombre} / ${apertura.planEstudio.codigoProgramaCnof} - ${apertura.planEstudio.nombrePrograma}`,
    grupos: apertura.grupos.length
      ? apertura.grupos
      : Array.from({ length: apertura.cantidadGrupos }, (_, index) => ({ numeroGrupo: index + 1, numeroModulo: 1, docente: null }))
  }));

  return (
    <>
      <PageHeader title="Nuevo estudiante" description="El estudiante se asociara automaticamente al CETPRO del director." />
      {error === "modulo-aprobado" || error === "modulo-matriculado" ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error === "modulo-aprobado"
            ? "No se puede matricular al estudiante porque ya aprobo ese mismo modulo en otro ciclo."
            : "El estudiante ya tiene una matricula vigente en ese mismo modulo."}
        </div>
      ) : null}
      <section className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <form action={createEstudiante} className="grid gap-4 md:grid-cols-2">
          <MatriculaFields aperturas={aperturaOptions} />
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
          <div className="flex flex-wrap gap-2 md:col-span-2">
            <Link href="/director/estudiantes" className="btn-secondary">Cancelar</Link>
            <button className="btn-primary" type="submit">
              <Save className="h-4 w-4" />
              Guardar estudiante
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
