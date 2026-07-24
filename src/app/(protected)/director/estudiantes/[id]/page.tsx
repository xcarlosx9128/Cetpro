import { Rol } from "@prisma/client";
import { Power, QrCode, Save, UserMinus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DocumentStatusBadge, StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { MatriculaFields, type MatriculaAperturaOption } from "@/components/matricula-fields";
import { PageHeader } from "@/components/page-header";
import { estadoDocumentoLabels, formatDate, formatDateInput, fullName, tipoDocumentoLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { removeEstudianteCurso, toggleEstudiante, updateEstudiante } from "@/server/actions/director";

type Props = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function EstudianteDetallePage({ params, searchParams }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const { id } = await params;
  const query = (await searchParams) ?? {};
  const error = typeof query.error === "string" ? query.error : "";

  const [estudiante, aperturas] = await Promise.all([
    prisma.estudiante.findFirst({
      where: { id, cetproId: user.cetproId },
      include: {
        planEstudio: { include: { nivelFormacion: true } },
        documentos: {
          include: { periodoAcademico: true },
          orderBy: { fechaEmision: "desc" }
        }
      }
    }),
    prisma.cicloProgramaEstudio.findMany({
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
    })
  ]);

  if (!estudiante) notFound();
  const aperturaOptions: MatriculaAperturaOption[] = aperturas.map((apertura) => ({
    id: apertura.id,
    label: `${apertura.cicloAcademico.nombre} / ${apertura.planEstudio.codigoProgramaCnof} - ${apertura.planEstudio.nombrePrograma}`,
    grupos: apertura.grupos.length
      ? apertura.grupos
      : Array.from({ length: apertura.cantidadGrupos }, (_, index) => ({ numeroGrupo: index + 1, numeroModulo: 1, docente: null }))
  }));

  return (
    <>
      <PageHeader
        title={fullName(estudiante)}
        description={`DNI ${estudiante.dni} / Token publico ${estudiante.publicToken}`}
        action={
          <Link href={`/director/qr/${estudiante.id}`} className="btn-primary">
            <QrCode className="h-4 w-4" />
            Generar QR
          </Link>
        }
      />
      {error === "modulo-aprobado" || error === "modulo-matriculado" ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error === "modulo-aprobado"
            ? "No se puede matricular al estudiante porque ya aprobo ese mismo modulo en otro ciclo."
            : "El estudiante ya tiene una matricula vigente en ese mismo modulo."}
        </div>
      ) : null}

      <section className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink-900">Datos del estudiante</h2>
          <StatusBadge active={estudiante.estado} />
        </div>
        <form action={updateEstudiante} encType="multipart/form-data" className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={estudiante.id} />
          <MatriculaFields
            aperturas={aperturaOptions}
            defaultAperturaId={estudiante.cicloProgramaEstudioId}
            defaultGrupo={estudiante.numeroGrupo}
          />
          <div>
            <label className="label">DNI</label>
            <input name="dni" defaultValue={estudiante.dni} className="input mt-1" maxLength={8} required />
          </div>
          <div>
            <label className="label">Nombres</label>
            <input name="nombres" defaultValue={estudiante.nombres} className="input mt-1" required />
          </div>
          <div>
            <label className="label">Apellidos</label>
            <input name="apellidos" defaultValue={estudiante.apellidos} className="input mt-1" required />
          </div>
          <div>
            <label className="label">Fecha de nacimiento</label>
            <input name="fechaNacimiento" type="date" defaultValue={formatDateInput(estudiante.fechaNacimiento)} className="input mt-1" />
          </div>
          <div className="md:col-span-2 grid gap-3 sm:grid-cols-[96px_1fr] sm:items-end">
            <div className="h-24 w-24 overflow-hidden rounded-md border border-ink-100 bg-ink-50">
              {estudiante.fotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={estudiante.fotoUrl} alt={fullName(estudiante)} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-ink-400">Sin foto</div>
              )}
            </div>
            <div>
              <label className="label">Foto del estudiante</label>
              <input name="foto" type="file" accept="image/png,image/jpeg,image/webp" className="input mt-1" />
              <p className="mt-1 text-xs text-ink-500">Opcional. Si subes una nueva foto, reemplaza la vista del estudiante.</p>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <button className="btn-primary" type="submit">
              <Save className="h-4 w-4" />
              Guardar
            </button>
          </div>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {estudiante.cicloProgramaEstudioId || estudiante.cicloProgramaGrupoId ? (
            <form action={removeEstudianteCurso}>
              <input type="hidden" name="id" value={estudiante.id} />
              <input type="hidden" name="returnTo" value={`/director/estudiantes/${estudiante.id}`} />
              <button className="btn-danger" type="submit">
                <UserMinus className="h-4 w-4" />
                Quitar del curso
              </button>
            </form>
          ) : null}
          <form action={toggleEstudiante}>
            <input type="hidden" name="id" value={estudiante.id} />
            <button className="btn-secondary" type="submit">
              <Power className="h-4 w-4" />
              {estudiante.estado ? "Desactivar estudiante" : "Activar estudiante"}
            </button>
          </form>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink-900">Documentos</h2>
          <Link href={`/director/documentos?q=${encodeURIComponent(estudiante.dni)}`} className="btn-secondary">Ver titulos</Link>
        </div>
        {estudiante.documentos.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Codigo de Registro Institucional</th>
                  <th>Modulo</th>
                  <th>Periodo</th>
                  <th>Emision</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {estudiante.documentos.map((documento) => (
                  <tr key={documento.id}>
                    <td>{tipoDocumentoLabels[documento.tipo]}</td>
                    <td className="font-medium text-ink-900">{documento.numeroDocumento}</td>
                    <td>
                      <p>{documento.modulo ?? "-"}</p>
                      {documento.nombreModulo ? <p className="text-xs text-ink-500">{documento.nombreModulo}</p> : null}
                    </td>
                    <td>{documento.periodoAcademico.nombre}</td>
                    <td>{formatDate(documento.fechaEmision)}</td>
                    <td>
                      <DocumentStatusBadge estado={documento.estado} />
                      <span className="sr-only">{estadoDocumentoLabels[documento.estado]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Sin documentos" />
        )}
      </section>
    </>
  );
}
