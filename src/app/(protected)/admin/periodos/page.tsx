import { Rol } from "@prisma/client";
import { Power, Save } from "lucide-react";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { formatDate, formatDateInput } from "@/lib/format";
import { certificationWindow, certificationWindowLabel } from "@/lib/periodos";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createPeriodo, togglePeriodo, updatePeriodo } from "@/server/actions/admin";

export default async function AdminPeriodosPage() {
  await requireUser([Rol.ADMINISTRADOR]);
  const periodos = await prisma.periodoAcademico.findMany({
    include: { _count: { select: { documentos: true } } },
    orderBy: { fechaInicio: "desc" }
  });

  return (
    <>
      <PageHeader title="Periodos academicos" description="Crear y administrar periodos de emision." />

      <section className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <h2 className="mb-4 text-base font-semibold text-ink-900">Nuevo periodo</h2>
        <form action={createPeriodo} className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_180px_auto]">
          <div>
            <label className="label">Nombre</label>
            <input name="nombre" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Inicio</label>
            <input name="fechaInicio" type="date" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Fin</label>
            <input name="fechaFin" type="date" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Dias para ingresar certificaciones</label>
            <input name="diasRegistroCertificaciones" type="number" min={1} max={365} defaultValue={15} className="input mt-1" required />
          </div>
          <button className="btn-primary self-end" type="submit">
            <Save className="h-4 w-4" />
            Crear
          </button>
        </form>
      </section>

      {periodos.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Periodo</th>
                <th>Inicio</th>
                <th>Fin</th>
                <th>Plazo ingreso</th>
                <th>Ventana</th>
                <th>Certificaciones</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {periodos.map((periodo) => {
                const window = certificationWindow(periodo);

                return (
                  <tr key={periodo.id}>
                    <td className="font-medium text-ink-900">{periodo.nombre}</td>
                    <td>{formatDate(periodo.fechaInicio)}</td>
                    <td>{formatDate(periodo.fechaFin)}</td>
                    <td>{periodo.diasRegistroCertificaciones} dias</td>
                    <td>
                      <p className="font-semibold text-ink-900">{certificationWindowLabel(periodo)}</p>
                      <p className="text-xs text-ink-500">{formatDate(window.inicio)} - {formatDate(window.fin)}</p>
                    </td>
                    <td>{periodo._count.documentos}</td>
                    <td><StatusBadge active={periodo.estado} /></td>
                    <td className="min-w-80">
                      <details>
                        <summary className="cursor-pointer text-sm font-semibold text-brand-700">Editar</summary>
                        <form action={updatePeriodo} className="mt-3 grid gap-2">
                          <input type="hidden" name="id" value={periodo.id} />
                          <input name="nombre" defaultValue={periodo.nombre} className="input" required />
                          <input name="fechaInicio" type="date" defaultValue={formatDateInput(periodo.fechaInicio)} className="input" required />
                          <input name="fechaFin" type="date" defaultValue={formatDateInput(periodo.fechaFin)} className="input" required />
                          <input name="diasRegistroCertificaciones" type="number" min={1} max={365} defaultValue={periodo.diasRegistroCertificaciones} className="input" required />
                          <button className="btn-secondary justify-start" type="submit">
                            <Save className="h-4 w-4" />
                            Guardar
                          </button>
                        </form>
                        <form action={togglePeriodo} className="mt-2">
                          <input type="hidden" name="id" value={periodo.id} />
                          <button className="btn-secondary justify-start" type="submit">
                            <Power className="h-4 w-4" />
                            {periodo.estado ? "Desactivar" : "Activar"}
                          </button>
                        </form>
                      </details>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin periodos registrados" />
      )}
    </>
  );
}
