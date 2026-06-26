import { Rol } from "@prisma/client";
import { Power, Save } from "lucide-react";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createUgel, toggleUgel, updateUgel } from "@/server/actions/admin";

export default async function AdminUgelPage() {
  await requireUser([Rol.ADMINISTRADOR]);
  const ugeles = await prisma.ugel.findMany({
    include: { _count: { select: { cetpros: true } } },
    orderBy: { nombre: "asc" }
  });

  return (
    <>
      <PageHeader title="UGEL" description="Crear, editar, listar y desactivar UGEL." />

      <section className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <h2 className="mb-4 text-base font-semibold text-ink-900">Nueva UGEL</h2>
        <form action={createUgel} className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <div>
            <label className="label">Nombre</label>
            <input name="nombre" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Provincia</label>
            <input name="provincia" className="input mt-1" required />
          </div>
          <button className="btn-primary self-end" type="submit">
            <Save className="h-4 w-4" />
            Crear
          </button>
        </form>
      </section>

      {ugeles.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Provincia</th>
                <th>CETPRO</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ugeles.map((ugel) => (
                <tr key={ugel.id}>
                  <td className="font-medium text-ink-900">{ugel.nombre}</td>
                  <td>{ugel.provincia}</td>
                  <td>{ugel._count.cetpros}</td>
                  <td><StatusBadge active={ugel.estado} /></td>
                  <td className="min-w-80">
                    <details className="space-y-3">
                      <summary className="cursor-pointer text-sm font-semibold text-brand-700">Editar</summary>
                      <form action={updateUgel} className="mt-3 grid gap-2">
                        <input type="hidden" name="id" value={ugel.id} />
                        <input name="nombre" defaultValue={ugel.nombre} className="input" required />
                        <input name="provincia" defaultValue={ugel.provincia} className="input" required />
                        <button className="btn-secondary justify-start" type="submit">
                          <Save className="h-4 w-4" />
                          Guardar
                        </button>
                      </form>
                      <form action={toggleUgel} className="mt-2">
                        <input type="hidden" name="id" value={ugel.id} />
                        <button className="btn-secondary justify-start" type="submit">
                          <Power className="h-4 w-4" />
                          {ugel.estado ? "Desactivar" : "Activar"}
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
        <EmptyState title="Sin UGEL registradas" />
      )}
    </>
  );
}
