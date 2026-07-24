import { EstadoSolicitudMatricula, Rol } from "@prisma/client";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Search,
  UserCheck,
  UserPlus,
  XCircle
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { formatDate, fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { resolveSolicitudMatricula } from "@/server/actions/matriculas";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const statusLabels: Record<EstadoSolicitudMatricula, string> = {
  PENDIENTE: "Pendiente",
  APROBADA: "Aprobada",
  RECHAZADA: "Rechazada"
};

const statusClasses: Record<EstadoSolicitudMatricula, string> = {
  PENDIENTE: "bg-amber-50 text-amber-700 ring-amber-200",
  APROBADA: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  RECHAZADA: "bg-red-50 text-red-700 ring-red-200"
};

const successMessages: Record<string, string> = {
  "solicitud-aprobada": "La solicitud fue aprobada y la matricula ya esta activa.",
  "solicitud-rechazada": "La solicitud fue rechazada y el docente podra ver el motivo."
};

const errorMessages: Record<string, string> = {
  "datos-invalidos": "Revisa la decision y la observacion ingresada.",
  "solicitud-no-disponible": "La solicitud ya fue revisada o no esta disponible para este CETPRO.",
  "destino-no-disponible": "El ciclo o grupo solicitado ya no esta disponible. Puedes rechazar la solicitud indicando el motivo.",
  "destino-modificado": "El programa, modulo o grupo cambio desde que se envio la solicitud. Rechazala para que el docente vuelva a registrarla.",
  "modulo-aprobado": "No se puede aprobar: el estudiante ya aprobo este modulo.",
  "modulo-matriculado": "No se puede aprobar: el estudiante tiene otra matricula vigente en este modulo.",
  "conflicto-datos": "Otro proceso modifico los datos relacionados. Actualiza la bandeja e intentalo nuevamente.",
  "error-inesperado": "No se pudo procesar la solicitud. Intentalo nuevamente."
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function normalized(value: string | null | undefined) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function sameDate(left: Date | null, right: Date | null) {
  if (!left && !right) return true;
  if (!left || !right) return false;
  return left.toISOString().slice(0, 10) === right.toISOString().slice(0, 10);
}

function ComparisonField({
  label,
  registered,
  requested,
  matches
}: {
  label: string;
  registered: string;
  requested: string;
  matches: boolean;
}) {
  return (
    <div className={`grid gap-2 rounded-lg border p-3 sm:grid-cols-[120px_1fr_1fr_auto] sm:items-center ${matches ? "border-ink-100 bg-white" : "border-amber-200 bg-amber-50/70"}`}>
      <p className="text-xs font-bold uppercase tracking-normal text-ink-500">{label}</p>
      <div>
        <p className="text-[11px] font-semibold uppercase text-ink-400 sm:hidden">Registrado</p>
        <p className="text-sm font-semibold text-ink-900">{registered || "-"}</p>
      </div>
      <div>
        <p className="text-[11px] font-semibold uppercase text-ink-400 sm:hidden">Solicitud</p>
        <p className="text-sm text-ink-700">{requested || "-"}</p>
      </div>
      <span className={`justify-self-start rounded-md px-2 py-1 text-[11px] font-bold ring-1 ${matches ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-100 text-amber-800 ring-amber-200"}`}>
        {matches ? "Coincide" : "Diferente"}
      </span>
    </div>
  );
}

export default async function DirectorMatriculasPage({ searchParams }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();

  const params = (await searchParams) ?? {};
  const rawStatus = firstValue(params.estado);
  const estado = Object.values(EstadoSolicitudMatricula).includes(rawStatus as EstadoSolicitudMatricula)
    ? rawStatus as EstadoSolicitudMatricula
    : EstadoSolicitudMatricula.PENDIENTE;
  const q = firstValue(params.q)?.trim() ?? "";
  const ok = firstValue(params.ok) ?? "";
  const error = firstValue(params.error) ?? "";

  const where = {
    cetproId: user.cetproId,
    estado,
    ...(q
      ? {
          OR: [
            { dni: { contains: q } },
            { nombres: { contains: q, mode: "insensitive" as const } },
            { apellidos: { contains: q, mode: "insensitive" as const } },
            { codigoProgramaCnof: { contains: q, mode: "insensitive" as const } },
            { solicitadoPor: { nombres: { contains: q, mode: "insensitive" as const } } },
            { solicitadoPor: { apellidos: { contains: q, mode: "insensitive" as const } } }
          ]
        }
      : {})
  };

  const [solicitudes, pendientes, aprobadas, rechazadas] = await Promise.all([
    prisma.solicitudMatricula.findMany({
      where,
      include: {
        grupo: {
          include: {
            cicloProgramaEstudio: {
              include: {
                cicloAcademico: true,
                planEstudio: true
              }
            }
          }
        },
        solicitadoPor: {
          select: { id: true, nombres: true, apellidos: true, dni: true }
        },
        revisadoPor: {
          select: { id: true, nombres: true, apellidos: true }
        },
        estudiante: {
          select: { id: true, nombres: true, apellidos: true, dni: true }
        },
        matricula: {
          select: { id: true, estado: true }
        }
      },
      orderBy: estado === EstadoSolicitudMatricula.PENDIENTE
        ? { createdAt: "asc" }
        : { revisadoAt: "desc" },
      take: 200
    }),
    prisma.solicitudMatricula.count({
      where: { cetproId: user.cetproId, estado: EstadoSolicitudMatricula.PENDIENTE }
    }),
    prisma.solicitudMatricula.count({
      where: { cetproId: user.cetproId, estado: EstadoSolicitudMatricula.APROBADA }
    }),
    prisma.solicitudMatricula.count({
      where: { cetproId: user.cetproId, estado: EstadoSolicitudMatricula.RECHAZADA }
    })
  ]);

  const existingStudents = solicitudes.length
    ? await prisma.estudiante.findMany({
        where: {
          cetproId: user.cetproId,
          dni: { in: [...new Set(solicitudes.map((solicitud) => solicitud.dni))] }
        },
        select: {
          id: true,
          dni: true,
          nombres: true,
          apellidos: true,
          fechaNacimiento: true,
          estado: true,
          planEstudio: {
            select: { codigoProgramaCnof: true, nombrePrograma: true }
          }
        }
      })
    : [];
  const existingByDni = new Map(existingStudents.map((student) => [student.dni, student]));

  const tabs = [
    { estado: EstadoSolicitudMatricula.PENDIENTE, label: "Pendientes", count: pendientes },
    { estado: EstadoSolicitudMatricula.APROBADA, label: "Aprobadas", count: aprobadas },
    { estado: EstadoSolicitudMatricula.RECHAZADA, label: "Rechazadas", count: rechazadas }
  ];

  return (
    <>
      <PageHeader
        title="Validar matriculas"
        description="Revisa las solicitudes enviadas por los docentes antes de incorporar estudiantes a sus grupos."
        action={<Link href="/director/estudiantes" className="btn-secondary">Ver estudiantes</Link>}
      />

      {ok && successMessages[ok] ? (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800" role="status">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>{successMessages[ok]}</p>
        </div>
      ) : null}
      {error && errorMessages[error] ? (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800" role="alert">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>{errorMessages[error]}</p>
        </div>
      ) : null}

      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Estados de solicitudes">
        {tabs.map((tab) => {
          const active = tab.estado === estado;
          return (
            <Link
              key={tab.estado}
              href={`/director/matriculas?estado=${tab.estado}`}
              className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-bold ring-1 transition ${active ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-ink-600 ring-ink-200 hover:bg-ink-50 hover:text-ink-900"}`}
              aria-current={active ? "page" : undefined}
            >
              {tab.label}
              <span className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${active ? "bg-white/20 text-white" : "bg-ink-100 text-ink-600"}`}>
                {tab.count}
              </span>
            </Link>
          );
        })}
      </nav>

      <form className="mb-5 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <input type="hidden" name="estado" value={estado} />
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" aria-hidden="true" />
          <input
            name="q"
            defaultValue={q}
            className="input pl-9"
            placeholder="Buscar por DNI, estudiante, programa o docente"
          />
        </div>
        <button className="btn-secondary" type="submit">Buscar</button>
      </form>

      {solicitudes.length ? (
        <div className="space-y-5">
          {solicitudes.map((solicitud) => {
            const existing = existingByDni.get(solicitud.dni);
            const grupo = solicitud.grupo;
            const apertura = grupo?.cicloProgramaEstudio;
            const destinationMatches = Boolean(
              grupo &&
              apertura &&
              apertura.estado &&
              apertura.cicloAcademico.estado &&
              apertura.cicloAcademico.cetproId === user.cetproId &&
              apertura.codigoProgramaCnof === solicitud.codigoProgramaCnof &&
              grupo.numeroGrupo === solicitud.numeroGrupo &&
              grupo.numeroModulo === solicitud.numeroModulo
            );
            const isPending = solicitud.estado === EstadoSolicitudMatricula.PENDIENTE;
            const namesMatch = existing ? normalized(existing.nombres) === normalized(solicitud.nombres) : true;
            const surnamesMatch = existing ? normalized(existing.apellidos) === normalized(solicitud.apellidos) : true;
            const birthDateMatches = existing ? sameDate(existing.fechaNacimiento, solicitud.fechaNacimiento) : true;
            const identityDiffers = !namesMatch || !surnamesMatch || !birthDateMatches;

            return (
              <article key={solicitud.id} id={`solicitud-${solicitud.id}`} className="overflow-hidden rounded-xl border border-ink-200 bg-white shadow-card">
                <header className="flex flex-col gap-3 border-b border-ink-100 bg-ink-50/60 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex rounded-md px-2.5 py-1 text-xs font-bold ring-1 ${statusClasses[solicitud.estado]}`}>
                        {statusLabels[solicitud.estado]}
                      </span>
                      {existing && isPending ? (
                        <span className="inline-flex rounded-md bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 ring-1 ring-sky-200">
                          DNI ya registrado
                        </span>
                      ) : null}
                      {identityDiffers && isPending ? (
                        <span className="inline-flex rounded-md bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                          Datos diferentes
                        </span>
                      ) : null}
                    </div>
                    <h2 className="mt-3 text-lg font-bold text-ink-900">{fullName(solicitud)}</h2>
                    <p className="mt-1 font-mono text-sm font-semibold text-ink-500">DNI {solicitud.dni}</p>
                  </div>
                  <div className="text-sm text-ink-500 sm:text-right">
                    <p className="inline-flex items-center gap-1.5 font-semibold text-ink-700 sm:justify-end">
                      <Clock3 className="h-4 w-4" aria-hidden="true" />
                      Enviada {formatDateTime(solicitud.createdAt)}
                    </p>
                    <p className="mt-1">Por {fullName(solicitud.solicitadoPor)}</p>
                  </div>
                </header>

                <div className="grid gap-5 p-5 lg:grid-cols-2">
                  <section>
                    <p className="text-xs font-bold uppercase tracking-normal text-ink-400">Datos enviados</p>
                    <dl className="mt-3 grid gap-3 rounded-lg border border-ink-100 bg-ink-50/60 p-4 sm:grid-cols-2">
                      <div>
                        <dt className="text-xs font-semibold text-ink-500">Nombres</dt>
                        <dd className="mt-1 text-sm font-semibold text-ink-900">{solicitud.nombres}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-ink-500">Apellidos</dt>
                        <dd className="mt-1 text-sm font-semibold text-ink-900">{solicitud.apellidos}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-ink-500">Fecha de nacimiento</dt>
                        <dd className="mt-1 text-sm font-semibold text-ink-900">{formatDate(solicitud.fechaNacimiento)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-semibold text-ink-500">DNI del docente</dt>
                        <dd className="mt-1 text-sm font-semibold text-ink-900">{solicitud.solicitadoPor.dni}</dd>
                      </div>
                    </dl>
                    {solicitud.observacionDocente ? (
                      <div className="mt-3 rounded-lg border border-sky-100 bg-sky-50 p-3 text-sm text-sky-800">
                        <p className="text-xs font-bold uppercase tracking-normal text-sky-600">Observacion del docente</p>
                        <p className="mt-1 whitespace-pre-line">{solicitud.observacionDocente}</p>
                      </div>
                    ) : null}
                  </section>

                  <section>
                    <p className="text-xs font-bold uppercase tracking-normal text-ink-400">Destino solicitado</p>
                    <div className={`mt-3 rounded-lg border p-4 ${destinationMatches ? "border-ink-100 bg-ink-50/60" : "border-red-200 bg-red-50"}`}>
                      <p className="font-mono text-xs font-bold text-ink-500">{solicitud.codigoProgramaCnof}</p>
                      <h3 className="mt-1 font-bold text-ink-900">
                        {apertura?.planEstudio.nombrePrograma ?? "Programa no disponible"}
                      </h3>
                      <p className="mt-2 text-sm text-ink-600">
                        {apertura?.cicloAcademico.nombre ?? "Ciclo no disponible"} / Grupo {solicitud.numeroGrupo} / M{solicitud.numeroModulo}
                      </p>
                      {!destinationMatches && isPending ? (
                        <div className="mt-3 flex items-start gap-2 rounded-md bg-red-100/70 p-3 text-sm font-semibold text-red-800">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                          <p>El destino cambio o dejo de estar activo. Esta solicitud no puede aprobarse.</p>
                        </div>
                      ) : null}
                    </div>
                  </section>
                </div>

                {isPending ? (
                  <div className="border-t border-ink-100 px-5 pb-5 pt-1">
                    {existing ? (
                      <section className="mt-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="text-xs font-bold uppercase tracking-normal text-amber-700">Comparacion con registro existente</p>
                            <h3 className="mt-1 font-bold text-ink-900">Este DNI ya pertenece a {fullName(existing)}</h3>
                            <p className="mt-1 text-sm text-ink-600">
                              Al aprobar se conservaran sus datos registrados y se activara solamente la nueva matricula.
                            </p>
                          </div>
                          <Link href={`/director/estudiantes/${existing.id}`} className="btn-secondary shrink-0">Ver registro</Link>
                        </div>
                        <div className="mt-4 hidden grid-cols-[120px_1fr_1fr_auto] gap-2 px-3 text-[11px] font-bold uppercase text-ink-400 sm:grid">
                          <span>Campo</span><span>Registrado</span><span>Solicitud</span><span>Revision</span>
                        </div>
                        <div className="mt-2 space-y-2">
                          <ComparisonField label="Nombres" registered={existing.nombres} requested={solicitud.nombres} matches={namesMatch} />
                          <ComparisonField label="Apellidos" registered={existing.apellidos} requested={solicitud.apellidos} matches={surnamesMatch} />
                          <ComparisonField
                            label="Nacimiento"
                            registered={formatDate(existing.fechaNacimiento)}
                            requested={formatDate(solicitud.fechaNacimiento)}
                            matches={birthDateMatches}
                          />
                        </div>
                      </section>
                    ) : (
                      <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                        <UserPlus className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                        <div>
                          <p className="font-bold">Estudiante nuevo</p>
                          <p className="mt-1">Al aprobar se creara el registro del estudiante y su matricula en el grupo indicado.</p>
                        </div>
                      </div>
                    )}

                    <div className="mt-4 grid gap-3 lg:grid-cols-2">
                      {destinationMatches ? (
                        <details className="group rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold text-emerald-800 [&::-webkit-details-marker]:hidden">
                            <span className="inline-flex items-center gap-2"><UserCheck className="h-5 w-5" aria-hidden="true" />Aprobar matricula</span>
                            <span className="text-xs font-semibold group-open:hidden">Revisar</span>
                          </summary>
                          <form action={resolveSolicitudMatricula} className="mt-4 border-t border-emerald-200 pt-4">
                            <input type="hidden" name="id" value={solicitud.id} />
                            <input type="hidden" name="decision" value="APROBAR" />
                            <label className="label" htmlFor={`approve-note-${solicitud.id}`}>Observacion interna (opcional)</label>
                            <textarea id={`approve-note-${solicitud.id}`} name="observacion" maxLength={500} rows={2} className="input mt-1 h-auto resize-y" />
                            <p className="mt-2 text-xs leading-5 text-emerald-800">
                              Confirma que el DNI y el destino academico son correctos. Esta accion activa la matricula.
                            </p>
                            <button className="btn-primary mt-3" type="submit">
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              Confirmar aprobacion
                            </button>
                          </form>
                        </details>
                      ) : (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800">
                          La aprobacion esta bloqueada hasta contar con un destino academico valido.
                        </div>
                      )}

                      <details className="group rounded-xl border border-red-200 bg-red-50/60 p-4">
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold text-red-800 [&::-webkit-details-marker]:hidden">
                          <span className="inline-flex items-center gap-2"><XCircle className="h-5 w-5" aria-hidden="true" />Rechazar solicitud</span>
                          <span className="text-xs font-semibold group-open:hidden">Indicar motivo</span>
                        </summary>
                        <form action={resolveSolicitudMatricula} className="mt-4 border-t border-red-200 pt-4">
                          <input type="hidden" name="id" value={solicitud.id} />
                          <input type="hidden" name="decision" value="RECHAZAR" />
                          <label className="label" htmlFor={`reject-note-${solicitud.id}`}>Motivo del rechazo</label>
                          <textarea
                            id={`reject-note-${solicitud.id}`}
                            name="observacion"
                            minLength={3}
                            maxLength={500}
                            rows={3}
                            className="input mt-1 h-auto resize-y"
                            placeholder="Explica que debe corregir el docente"
                            required
                          />
                          <button className="btn-danger mt-3" type="submit">
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            Confirmar rechazo
                          </button>
                        </form>
                      </details>
                    </div>
                  </div>
                ) : (
                  <footer className="flex flex-col gap-3 border-t border-ink-100 bg-ink-50/50 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-ink-800">
                        Revisada por {solicitud.revisadoPor ? fullName(solicitud.revisadoPor) : "-"} / {formatDateTime(solicitud.revisadoAt)}
                      </p>
                      {solicitud.observacionRevision ? (
                        <p className="mt-1 whitespace-pre-line text-sm text-ink-600">{solicitud.observacionRevision}</p>
                      ) : null}
                    </div>
                    {solicitud.estudiante ? (
                      <Link href={`/director/estudiantes/${solicitud.estudiante.id}`} className="btn-secondary shrink-0">
                        Ver estudiante
                      </Link>
                    ) : null}
                  </footer>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title={q ? "Sin coincidencias" : `Sin solicitudes ${statusLabels[estado].toLowerCase()}`}
          description={q ? "Prueba con otro DNI, nombre, programa o docente." : estado === EstadoSolicitudMatricula.PENDIENTE ? "Las nuevas solicitudes de los docentes apareceran en esta bandeja." : "Todavia no hay solicitudes en este estado."}
        />
      )}
    </>
  );
}
