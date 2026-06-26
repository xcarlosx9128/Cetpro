import { Rol } from "@prisma/client";
import { Power, Save } from "lucide-react";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { fullName, roleLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createUsuario, toggleUsuario } from "@/server/actions/admin";

export default async function AdminUsuariosPage() {
  await requireUser([Rol.ADMINISTRADOR]);
  const [usuarios, cetpros, ugeles] = await Promise.all([
    prisma.usuario.findMany({
      include: { cetpro: true, ugel: true },
      orderBy: [{ rol: "asc" }, { apellidos: "asc" }]
    }),
    prisma.cetpro.findMany({ where: { estado: true }, orderBy: { nombre: "asc" } }),
    prisma.ugel.findMany({ where: { estado: true }, orderBy: { nombre: "asc" } })
  ]);

  return (
    <>
      <PageHeader title="Usuarios" description="Registro de administradores, directores y especialistas." />

      <section className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <h2 className="mb-4 text-base font-semibold text-ink-900">Nuevo usuario</h2>
        <form action={createUsuario} className="grid gap-3 md:grid-cols-3 xl:grid-cols-4">
          <div>
            <label className="label">Rol</label>
            <select name="rol" className="input mt-1" required>
              {Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <div>
            <label className="label">CETPRO</label>
            <select name="cetproId" className="input mt-1">
              <option value="">No aplica</option>
              {cetpros.map((cetpro) => <option key={cetpro.id} value={cetpro.id}>{cetpro.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="label">UGEL</label>
            <select name="ugelId" className="input mt-1">
              <option value="">No aplica</option>
              {ugeles.map((ugel) => <option key={ugel.id} value={ugel.id}>{ugel.nombre}</option>)}
            </select>
          </div>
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
            Crear
          </button>
        </form>
      </section>

      {usuarios.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>DNI</th>
                <th>Rol</th>
                <th>Alcance</th>
                <th>Estado</th>
                <th>Accion</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((usuario) => (
                <tr key={usuario.id}>
                  <td>
                    <p className="font-medium text-ink-900">{fullName(usuario)}</p>
                    <p className="text-xs text-ink-500">{usuario.correo}</p>
                  </td>
                  <td>{usuario.dni}</td>
                  <td>{roleLabels[usuario.rol]}</td>
                  <td>{usuario.cetpro?.nombre ?? usuario.ugel?.nombre ?? "Regional"}</td>
                  <td><StatusBadge active={usuario.estado} /></td>
                  <td>
                    <form action={toggleUsuario}>
                      <input type="hidden" name="id" value={usuario.id} />
                      <button className="btn-secondary" type="submit">
                        <Power className="h-4 w-4" />
                        {usuario.estado ? "Desactivar" : "Activar"}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin usuarios registrados" />
      )}
    </>
  );
}
