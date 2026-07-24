import { EstadoSolicitudMatricula, Rol } from "@prisma/client";
import { Clock3, Send, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createSolicitudMatricula } from "@/server/actions/docente";

type Props = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const estadoLabels: Record<EstadoSolicitudMatricula, string> = {
  PENDIENTE: "Pendiente",
  APROBADA: "Aprobada",
  RECHAZADA: "Rechazada"
};

const estadoClasses: Record<EstadoSolicitudMatricula, string> = {
  PENDIENTE: "bg-amber-50 text-amber-700 ring-amber-200",
  APROBADA: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  RECHAZADA: "bg-red-50 text-red-700 ring-red-200"
};

const errorMessages: Record<string, string> = {
  "datos-invalidos": "Revisa los datos ingresados. El DNI debe tener 8 digitos y la fecha no puede ser futura.",
  "ya-matriculado": "El estudiante ya tiene una matricula activa en este grupo.",
  "modulo-aprobado": "El estudiante ya aprobo este modulo y no puede volver a matricularse.",
  "modulo-matriculado": "El estudiante ya tiene una matricula vigente en este modulo.",
  "solicitud-pendiente": "Ya existe una solicitud pendiente para este estudiante y modulo."
};

export default async function DocenteGrupoMatriculasPage({ params, searchParams }: Props) {
  const user = await requireUser([Rol.DOCENTE]);
  if (!user.cetproId) notFound();
  const { id } = await params;
  const query = (await searchParams) ?? {};
  const error = typeof query.error === "string" ? query.error : "";
  const ok = typeof query.ok === "string" ? query.ok : "";

  const grupo = await prisma.cicloProgramaGrupo.findFirst({
    where: {
      id,
      docenteId: user.id,
      cicloProgramaEstudio: {
        estado: true,
        cicloAcademico: {
          cetproId: user.cetproId,
          estado: true
        }
      }
    },
    include: {
      cicloProgramaEstudio: {
        include: {
          cicloAcademico: true,
          planEstudio: {
            include: {
              modulos: {
                where: { estado: true }
              }
            }
          }
        }
      },
      solicitudesMatricula: {
        where: { solicitadoPorId: user.id },
        include: {
          revisadoPor: {
            select: {
              nombres: true,
              apellidos: true
            }
          }
        },
        orderBy: { createdAt: "desc" },
        take: 100
      }
    }
  });

  if (!grupo) notFound();

  const apertura = grupo.cicloProgramaEstudio;
  const modulo = apertura.planEstudio.modulos.find((item) => item.numeroModulo === grupo.numeroModulo);

  return (
    <>
      <PageHeader
        title="Solicitudes de matricula"
        description={`${apertura.cicloAcademico.nombre} / ${apertura.planEstudio.nombrePrograma} / Grupo ${grupo.numeroGrupo} / M${grupo.numeroModulo}`}
        action={<Link href="/docente/dashboard" className="btn-secondary">Volver</Link>}
      />

      {ok === "solicitud-enviada" ? (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800" role="status">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          La solicitud fue enviada al director para su validacion.
        </div>
      ) : null}

      {errorMessages[error] ? (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700" role="alert">
          {errorMessages[error]}
        </div>
      ) : null}

      <section className="mb-6 rounded-xl border border-ink-100 bg-white p-4 shadow-soft sm:p-5">
        <div className="flex flex-col gap-4 border-b border-ink-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-mono text-xs font-semibold text-brand-700">{apertura.codigoProgramaCnof}</p>
            <h2 className="mt-1 text-lg font-semibold text-ink-900">{modulo?.nombreModulo ?? `Modulo ${grupo.numeroModulo}`}</h2>
            <p className="mt-1 text-sm text-ink-500">Grupo {grupo.numeroGrupo}. Solo puedes solicitar matriculas para este grupo asignado.</p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
            Requiere validacion
          </span>
        </div>

        <form action={createSolicitudMatricula} className="mt-5 grid gap-4 md:grid-cols-2">
          <input type="hidden" name="grupoId" value={grupo.id} />
          <div>
            <label className="label" htmlFor="solicitud-dni">DNI</label>
            <input
              id="solicitud-dni"
              name="dni"
              className="input mt-1"
              inputMode="numeric"
              pattern="[0-9]{8}"
              minLength={8}
              maxLength={8}
              autoComplete="off"
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="solicitud-fecha">Fecha de nacimiento</label>
            <input id="solicitud-fecha" name="fechaNacimiento" type="date" className="input mt-1" />
          </div>
          <div>
            <label className="label" htmlFor="solicitud-nombres">Nombres</label>
            <input id="solicitud-nombres" name="nombres" className="input mt-1" maxLength={120} autoComplete="off" required />
          </div>
          <div>
            <label className="label" htmlFor="solicitud-apellidos">Apellidos</label>
            <input id="solicitud-apellidos" name="apellidos" className="input mt-1" maxLength={120} autoComplete="off" required />
          </div>
          <div className="md:col-span-2">
            <label className="label" htmlFor="solicitud-observacion">Observacion para el director</label>
            <textarea
              id="solicitud-observacion"
              name="observacion"
              className="input mt-1 min-h-24 resize-y py-3"
              maxLength={500}
              placeholder="Dato adicional que ayude a revisar la solicitud (opcional)"
            />
          </div>
          <div className="flex flex-col gap-3 rounded-lg bg-ink-50 p-4 md:col-span-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-2xl text-sm leading-6 text-ink-600">
              El estudiante aparecera en el registro de notas solamente despues de que el director apruebe la solicitud.
            </p>
            <button className="btn-primary shrink-0" type="submit">
              <Send className="h-4 w-4" aria-hidden="true" />
              Enviar solicitud
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-ink-100 bg-white p-4 shadow-soft sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-ink-900">Historial de solicitudes</h2>
            <p className="mt-1 text-sm text-ink-500">Seguimiento de los estudiantes enviados para este grupo.</p>
          </div>
          <span className="rounded-full bg-ink-50 px-3 py-1 text-xs font-semibold text-ink-600 ring-1 ring-inset ring-ink-200">
            {grupo.solicitudesMatricula.length} registros
          </span>
        </div>

        {grupo.solicitudesMatricula.length ? (
          <div className="table-wrap mt-4">
            <table className="table">
              <thead>
                <tr>
                  <th>Estudiante</th>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th>Observaciones</th>
                </tr>
              </thead>
              <tbody>
                {grupo.solicitudesMatricula.map((solicitud) => (
                  <tr key={solicitud.id}>
                    <td>
                      <p className="font-semibold text-ink-900">{solicitud.apellidos}, {solicitud.nombres}</p>
                      <p className="text-xs text-ink-500">DNI {solicitud.dni}</p>
                    </td>
                    <td>
                      <p>{formatDate(solicitud.createdAt)}</p>
                      {solicitud.revisadoAt ? <p className="text-xs text-ink-500">Revisada: {formatDate(solicitud.revisadoAt)}</p> : null}
                    </td>
                    <td>
                      <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${estadoClasses[solicitud.estado]}`}>
                        {estadoLabels[solicitud.estado]}
                      </span>
                    </td>
                    <td className="max-w-md">
                      {solicitud.observacionRevision ? (
                        <p className="text-sm text-ink-700">Director: {solicitud.observacionRevision}</p>
                      ) : solicitud.observacionDocente ? (
                        <p className="text-sm text-ink-600">Enviada: {solicitud.observacionDocente}</p>
                      ) : (
                        <span className="text-ink-400">Sin observaciones</span>
                      )}
                      {solicitud.revisadoPor ? (
                        <p className="mt-1 text-xs text-ink-500">Por {solicitud.revisadoPor.nombres} {solicitud.revisadoPor.apellidos}</p>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState title="Sin solicitudes" description="Las solicitudes que envies para este grupo apareceran aqui." />
          </div>
        )}
      </section>
    </>
  );
}
