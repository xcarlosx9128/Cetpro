import { Rol } from "@prisma/client";
import { Power, Save } from "lucide-react";
import { notFound } from "next/navigation";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createProfesor, toggleProfesor, updateProfesor } from "@/server/actions/director";

export default async function DirectorProfesoresPage() {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();

  const profesores = await prisma.usuario.findMany({
    where: {
      cetproId: user.cetproId,
      rol: Rol.DOCENTE
    },
    include: {
      _count: {
        select: {
          gruposDocente: true
        }
      }
    },
    orderBy: [{ estado: "desc" }, { apellidos: "asc" }, { nombres: "asc" }]
  });

  return (
    <>
      <PageHeader
        title="Profesores"
        description="Registra los docentes de tu CETPRO para asignarlos a los grupos del ciclo academico."
      />

      <section className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <h2 className="mb-4 text-base font-semibold text-ink-900">Nuevo profesor</h2>
        <form action={createProfesor} className="grid gap-3 md:grid-cols-3 xl:grid-cols-4">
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
            <label className="label">Correo</label>
            <input name="correo" type="email" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Celular</label>
            <input name="celular" className="input mt-1" />
          </div>
          <div>
            <label className="label">Contrasena</label>
            <input name="password" type="password" className="input mt-1" minLength={8} required />
          </div>
          <button className="btn-primary self-end" type="submit">
            <Save className="h-4 w-4" />
            Crear profesor
          </button>
        </form>
      </section>

      {profesores.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Profesor</th>
                <th>DNI</th>
                <th>Grupos</th>
                <th>Estado</th>
                <th>Accion</th>
              </tr>
            </thead>
            <tbody>
              {profesores.map((profesor) => (
                <tr key={profesor.id}>
                  <td>
                    <p className="font-medium text-ink-900">{fullName(profesor)}</p>
                    <p className="text-xs text-ink-500">{profesor.correo}</p>
                    {profesor.celular ? <p className="text-xs text-ink-500">{profesor.celular}</p> : null}
                  </td>
                  <td>{profesor.dni}</td>
                  <td>{profesor._count.gruposDocente}</td>
                  <td>
                    <StatusBadge active={profesor.estado} />
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-2">
                      <details>
                        <summary className="btn-secondary cursor-pointer">Editar</summary>
                        <form action={updateProfesor} className="mt-3 grid min-w-72 gap-3 rounded-md border border-ink-100 bg-white p-3 shadow-soft">
                          <input type="hidden" name="id" value={profesor.id} />
                          <div>
                            <label className="label">DNI</label>
                            <input name="dni" defaultValue={profesor.dni} className="input mt-1" maxLength={8} required />
                          </div>
                          <div>
                            <label className="label">Nombres</label>
                            <input name="nombres" defaultValue={profesor.nombres} className="input mt-1" required />
                          </div>
                          <div>
                            <label className="label">Apellidos</label>
                            <input name="apellidos" defaultValue={profesor.apellidos} className="input mt-1" required />
                          </div>
                          <div>
                            <label className="label">Correo</label>
                            <input name="correo" type="email" defaultValue={profesor.correo} className="input mt-1" required />
                          </div>
                          <div>
                            <label className="label">Celular</label>
                            <input name="celular" defaultValue={profesor.celular ?? ""} className="input mt-1" />
                          </div>
                          <div>
                            <label className="label">Nueva contrasena</label>
                            <input name="password" type="password" className="input mt-1" minLength={8} />
                          </div>
                          <button className="btn-primary justify-self-start" type="submit">
                            <Save className="h-4 w-4" />
                            Guardar
                          </button>
                        </form>
                      </details>
                      <form action={toggleProfesor}>
                        <input type="hidden" name="id" value={profesor.id} />
                        <button className="btn-secondary" type="submit">
                          <Power className="h-4 w-4" />
                          {profesor.estado ? "Desactivar" : "Activar"}
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin profesores registrados" />
      )}
    </>
  );
}
