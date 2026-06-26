import { Rol } from "@prisma/client";
import { Power, Save } from "lucide-react";
import { notFound } from "next/navigation";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createPrograma, togglePrograma, updatePrograma } from "@/server/actions/director";

export default async function DirectorProgramasPage() {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();

  const programas = await prisma.programaEstudio.findMany({
    where: { cetproId: user.cetproId },
    include: { _count: { select: { estudiantes: true } } },
    orderBy: { nombre: "asc" }
  });

  return (
    <>
      <PageHeader title="Programas de estudio" description="Gestion de programas del CETPRO asignado." />

      <section className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <h2 className="mb-4 text-base font-semibold text-ink-900">Nuevo programa</h2>
        <form action={createPrograma} className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <div>
            <label className="label">Nombre</label>
            <input name="nombre" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Nivel</label>
            <input name="nivel" className="input mt-1" placeholder="Auxiliar Tecnico / Tecnico" required />
          </div>
          <button className="btn-primary self-end" type="submit">
            <Save className="h-4 w-4" />
            Crear
          </button>
        </form>
      </section>

      {programas.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Programa</th>
                <th>Nivel</th>
                <th>Estudiantes</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {programas.map((programa) => (
                <tr key={programa.id}>
                  <td className="font-medium text-ink-900">{programa.nombre}</td>
                  <td>{programa.nivel}</td>
                  <td>{programa._count.estudiantes}</td>
                  <td><StatusBadge active={programa.estado} /></td>
                  <td className="min-w-80">
                    <details>
                      <summary className="cursor-pointer text-sm font-semibold text-brand-700">Editar</summary>
                      <form action={updatePrograma} className="mt-3 grid gap-2">
                        <input type="hidden" name="id" value={programa.id} />
                        <input name="nombre" defaultValue={programa.nombre} className="input" required />
                        <input name="nivel" defaultValue={programa.nivel} className="input" required />
                        <button className="btn-secondary justify-start" type="submit">
                          <Save className="h-4 w-4" />
                          Guardar
                        </button>
                      </form>
                      <form action={togglePrograma} className="mt-2">
                        <input type="hidden" name="id" value={programa.id} />
                        <button className="btn-secondary justify-start" type="submit">
                          <Power className="h-4 w-4" />
                          {programa.estado ? "Desactivar" : "Activar"}
                        </button>
                      </form>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin programas registrados" />
      )}
    </>
  );
}
