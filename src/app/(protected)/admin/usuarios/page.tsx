import { Prisma, Rol } from "@prisma/client";
import { ChevronDown, Power, Save, Search, UserCog } from "lucide-react";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { fullName, roleLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createUsuario, toggleUsuario, updateUsuario } from "@/server/actions/admin";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

type FormUser = {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  correo: string;
  celular: string | null;
  rol: Rol;
  cetproId: string | null;
  ugelId: string | null;
};

type ScopeOption = {
  id: string;
  nombre: string;
  estado: boolean;
};

function UserFields({
  usuario,
  cetpros,
  ugeles,
  lockRole = false
}: {
  usuario?: FormUser;
  cetpros: ScopeOption[];
  ugeles: ScopeOption[];
  lockRole?: boolean;
}) {
  return (
    <>
      <div>
        <label className="label">Rol</label>
        {lockRole && usuario ? <input type="hidden" name="rol" value={usuario.rol} /> : null}
        <select name={lockRole ? undefined : "rol"} defaultValue={usuario?.rol ?? Rol.DIRECTOR} className="input mt-1" disabled={lockRole} required>
          {Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        {lockRole ? <p className="mt-1 text-xs text-ink-500">No puedes cambiar el rol de tu propia cuenta.</p> : null}
      </div>
      <div>
        <label className="label">CETPRO</label>
        <select name="cetproId" defaultValue={usuario?.cetproId ?? ""} className="input mt-1">
          <option value="">No aplica</option>
          {cetpros.map((cetpro) => (
            <option key={cetpro.id} value={cetpro.id} disabled={!cetpro.estado && usuario?.cetproId !== cetpro.id}>
              {cetpro.nombre}{cetpro.estado ? "" : " (inactivo)"}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-ink-500">Obligatorio para directores y docentes.</p>
      </div>
      <div>
        <label className="label">UGEL</label>
        <select name="ugelId" defaultValue={usuario?.ugelId ?? ""} className="input mt-1">
          <option value="">No aplica</option>
          {ugeles.map((ugel) => (
            <option key={ugel.id} value={ugel.id} disabled={!ugel.estado && usuario?.ugelId !== ugel.id}>
              {ugel.nombre}{ugel.estado ? "" : " (inactiva)"}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-ink-500">Obligatorio para especialistas UGEL.</p>
      </div>
      <div>
        <label className="label">DNI</label>
        <input name="dni" defaultValue={usuario?.dni} className="input mt-1" inputMode="numeric" pattern="[0-9]{8}" maxLength={8} required />
      </div>
      <div>
        <label className="label">Nombres</label>
        <input name="nombres" defaultValue={usuario?.nombres} className="input mt-1" required />
      </div>
      <div>
        <label className="label">Apellidos</label>
        <input name="apellidos" defaultValue={usuario?.apellidos} className="input mt-1" required />
      </div>
      <div>
        <label className="label">Correo</label>
        <input name="correo" type="email" defaultValue={usuario?.correo} className="input mt-1" required />
      </div>
      <div>
        <label className="label">Celular</label>
        <input name="celular" defaultValue={usuario?.celular ?? ""} className="input mt-1" />
      </div>
      <div>
        <label className="label">{usuario ? "Nueva contrasena" : "Contrasena"}</label>
        <input name="password" type="password" className="input mt-1" minLength={8} required={!usuario} autoComplete="new-password" />
        {usuario ? <p className="mt-1 text-xs text-ink-500">Déjala vacía para conservar la contraseña actual.</p> : null}
      </div>
    </>
  );
}

export default async function AdminUsuariosPage({ searchParams }: Props) {
  const currentUser = await requireUser([Rol.ADMINISTRADOR]);
  const params = (await searchParams) ?? {};
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const roleParam = typeof params.rol === "string" ? params.rol : "";
  const estado = typeof params.estado === "string" ? params.estado : "";
  const rol = Object.values(Rol).includes(roleParam as Rol) ? roleParam as Rol : undefined;
  const where: Prisma.UsuarioWhereInput = {
    ...(q ? {
      OR: [
        { dni: { contains: q } },
        { nombres: { contains: q, mode: "insensitive" } },
        { apellidos: { contains: q, mode: "insensitive" } },
        { correo: { contains: q, mode: "insensitive" } }
      ]
    } : {}),
    ...(rol ? { rol } : {}),
    ...(estado === "activos" ? { estado: true } : estado === "inactivos" ? { estado: false } : {})
  };

  const [usuarios, cetpros, ugeles, totalUsuarios, usuariosActivos] = await Promise.all([
    prisma.usuario.findMany({
      where,
      include: { cetpro: true, ugel: true },
      orderBy: [{ estado: "desc" }, { rol: "asc" }, { apellidos: "asc" }, { nombres: "asc" }]
    }),
    prisma.cetpro.findMany({ select: { id: true, nombre: true, estado: true }, orderBy: { nombre: "asc" } }),
    prisma.ugel.findMany({ select: { id: true, nombre: true, estado: true }, orderBy: { nombre: "asc" } }),
    prisma.usuario.count(),
    prisma.usuario.count({ where: { estado: true } })
  ]);

  return (
    <>
      <PageHeader title="Gestión de usuarios" description="Administra cuentas, roles, ámbitos de acceso, contraseñas y estado de todos los usuarios." />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="surface border-l-4 border-l-brand-500 p-5">
          <p className="eyebrow text-ink-500">Total</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-ink-900">{totalUsuarios}</p>
        </div>
        <div className="surface border-emerald-200 bg-emerald-50/70 p-5">
          <p className="eyebrow text-emerald-700">Activos</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-800">{usuariosActivos}</p>
        </div>
        <div className="surface border-l-4 border-l-ink-300 p-5">
          <p className="eyebrow text-ink-500">Inactivos</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-ink-900">{totalUsuarios - usuariosActivos}</p>
        </div>
      </div>

      <details className="surface group mb-6 overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 transition-colors hover:bg-brand-50/50 sm:p-5 [&::-webkit-details-marker]:hidden">
          <div className="flex items-center gap-3">
            <span className="icon-tile h-10 w-10">
              <UserCog className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-semibold text-ink-900">Crear nuevo usuario</h2>
              <p className="text-sm text-ink-500">Disponible para todos los roles del sistema.</p>
            </div>
          </div>
          <ChevronDown className="h-5 w-5 shrink-0 text-brand-700 transition-transform group-open:rotate-180" />
        </summary>
        <form action={createUsuario} className="grid gap-4 border-t border-ink-200 bg-ink-50/70 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
          <UserFields cetpros={cetpros} ugeles={ugeles} />
          <button className="btn-primary w-full self-end sm:w-auto md:justify-self-start" type="submit">
            <Save className="h-4 w-4" />
            Crear usuario
          </button>
        </form>
      </details>

      <form className="surface mb-5 grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(0,1fr)_220px_180px_auto]">
        <div className="relative sm:col-span-2 xl:col-span-1">
          <label className="sr-only" htmlFor="usuarios-q">Buscar usuarios</label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input id="usuarios-q" name="q" defaultValue={q} className="input pl-10" placeholder="Buscar por nombre, DNI o correo" />
        </div>
        <label className="sr-only" htmlFor="usuarios-rol">Filtrar por rol</label>
        <select id="usuarios-rol" name="rol" defaultValue={rol ?? ""} className="input">
          <option value="">Todos los roles</option>
          {Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
        <label className="sr-only" htmlFor="usuarios-estado">Filtrar por estado</label>
        <select id="usuarios-estado" name="estado" defaultValue={estado} className="input">
          <option value="">Todos los estados</option>
          <option value="activos">Activos</option>
          <option value="inactivos">Inactivos</option>
        </select>
        <button className="btn-primary w-full sm:w-auto sm:justify-self-start xl:justify-self-auto" type="submit">Filtrar</button>
      </form>

      {usuarios.length ? (
        <div className="space-y-3">
          {usuarios.map((usuario) => {
            const isCurrent = usuario.id === currentUser.id;
            const scope = usuario.cetpro?.nombre ?? usuario.ugel?.nombre ?? "Regional";

            return (
              <details key={usuario.id} className="surface group overflow-hidden" open={Boolean(q)}>
                <summary className="grid cursor-pointer list-none gap-4 p-4 transition-colors hover:bg-brand-50/50 sm:p-5 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center [&::-webkit-details-marker]:hidden">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-semibold text-ink-900">{fullName(usuario)}</p>
                      {isCurrent ? <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">Tu cuenta</span> : null}
                    </div>
                    <p className="truncate text-sm text-ink-500">{usuario.correo} · DNI {usuario.dni}</p>
                  </div>
                  <div className="grid min-w-0 gap-3 border-t border-ink-100 pt-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] sm:items-center xl:grid-cols-[minmax(8rem,10rem)_minmax(10rem,13rem)_auto_auto] xl:border-t-0 xl:pt-0">
                    <div className="min-w-0">
                      <p className="eyebrow text-[0.625rem] text-ink-500">Rol</p>
                      <p className="mt-0.5 truncate text-sm font-semibold text-ink-700">{roleLabels[usuario.rol]}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="eyebrow text-[0.625rem] text-ink-500">Ámbito</p>
                      <p className="mt-0.5 truncate text-sm text-ink-600" title={scope}>{scope}</p>
                    </div>
                    <div className="justify-self-start">
                      <StatusBadge active={usuario.estado} />
                    </div>
                    <span className="inline-flex items-center gap-1 justify-self-start text-sm font-semibold text-brand-700 sm:justify-self-end">
                      Gestionar
                      <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                    </span>
                  </div>
                </summary>

                <div className="border-t border-ink-200 bg-ink-50/70 p-4 sm:p-5">
                  <form action={updateUsuario} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    <input type="hidden" name="id" value={usuario.id} />
                    <UserFields usuario={usuario} cetpros={cetpros} ugeles={ugeles} lockRole={isCurrent} />
                    <button className="btn-primary w-full self-end sm:w-auto md:justify-self-start" type="submit">
                      <Save className="h-4 w-4" />
                      Guardar cambios
                    </button>
                  </form>

                  <div className="mt-5 flex flex-col gap-3 border-t border-ink-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="max-w-3xl text-sm text-ink-500">
                      {isCurrent ? "La cuenta de la sesión actual no puede desactivarse." : "Desactivar impide el acceso sin eliminar el historial del usuario."}
                    </p>
                    <form action={toggleUsuario}>
                      <input type="hidden" name="id" value={usuario.id} />
                      <button className="btn-secondary w-full sm:w-auto" type="submit" disabled={isCurrent && usuario.estado}>
                        <Power className="h-4 w-4" />
                        {isCurrent && usuario.estado ? "Sesión actual" : usuario.estado ? "Desactivar usuario" : "Activar usuario"}
                      </button>
                    </form>
                  </div>
                </div>
              </details>
            );
          })}
        </div>
      ) : (
        <EmptyState title="Sin usuarios encontrados" description="Cambia los filtros o registra un nuevo usuario." />
      )}
    </>
  );
}
