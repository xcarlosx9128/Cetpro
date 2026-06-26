import { Rol } from "@prisma/client";
import { Power, Save } from "lucide-react";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createCetpro, toggleCetpro, updateCetpro } from "@/server/actions/admin";

export default async function AdminCetprosPage() {
  await requireUser([Rol.ADMINISTRADOR]);
  const [cetpros, ugeles] = await Promise.all([
    prisma.cetpro.findMany({ include: { ugel: true }, orderBy: { nombre: "asc" } }),
    prisma.ugel.findMany({ where: { estado: true }, orderBy: { nombre: "asc" } })
  ]);

  return (
    <>
      <PageHeader title="CETPRO" description="Gestion de CETPRO asociados a una UGEL." />

      <section className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <h2 className="mb-4 text-base font-semibold text-ink-900">Nuevo CETPRO</h2>
        <form action={createCetpro} className="grid gap-3 md:grid-cols-3 xl:grid-cols-4">
          <div>
            <label className="label">UGEL</label>
            <select name="ugelId" className="input mt-1" required>
              <option value="">Seleccionar</option>
              {ugeles.map((ugel) => <option key={ugel.id} value={ugel.id}>{ugel.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Codigo modular</label>
            <input name="codigoModular" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Nombre</label>
            <input name="nombre" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Direccion</label>
            <input name="direccion" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Distrito</label>
            <input name="distrito" className="input mt-1" required />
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

      {cetpros.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Codigo</th>
                <th>CETPRO</th>
                <th>UGEL</th>
                <th>Ubicacion</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cetpros.map((cetpro) => (
                <tr key={cetpro.id}>
                  <td className="font-mono text-xs">{cetpro.codigoModular}</td>
                  <td className="font-medium text-ink-900">{cetpro.nombre}</td>
                  <td>{cetpro.ugel.nombre}</td>
                  <td>{cetpro.distrito}, {cetpro.provincia}</td>
                  <td><StatusBadge active={cetpro.estado} /></td>
                  <td className="min-w-96">
                    <details>
                      <summary className="cursor-pointer text-sm font-semibold text-brand-700">Editar</summary>
                      <form action={updateCetpro} className="mt-3 grid gap-2">
                        <input type="hidden" name="id" value={cetpro.id} />
                        <select name="ugelId" defaultValue={cetpro.ugelId} className="input" required>
                          {ugeles.map((ugel) => <option key={ugel.id} value={ugel.id}>{ugel.nombre}</option>)}
                        </select>
                        <input name="codigoModular" defaultValue={cetpro.codigoModular} className="input" required />
                        <input name="nombre" defaultValue={cetpro.nombre} className="input" required />
                        <input name="direccion" defaultValue={cetpro.direccion} className="input" required />
                        <input name="distrito" defaultValue={cetpro.distrito} className="input" required />
                        <input name="provincia" defaultValue={cetpro.provincia} className="input" required />
                        <button className="btn-secondary justify-start" type="submit">
                          <Save className="h-4 w-4" />
                          Guardar
                        </button>
                      </form>
                      <form action={toggleCetpro} className="mt-2">
                        <input type="hidden" name="id" value={cetpro.id} />
                        <button className="btn-secondary justify-start" type="submit">
                          <Power className="h-4 w-4" />
                          {cetpro.estado ? "Desactivar" : "Activar"}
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
        <EmptyState title="Sin CETPRO registrados" />
      )}
    </>
  );
}
