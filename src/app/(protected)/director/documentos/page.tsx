import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";
import { CheckCircle2, CircleSlash2, Download, Eye, Search } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DocumentStatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { StudentPhotoButton } from "@/components/student-photo-button";
import { TituloCodesButton } from "@/components/titulo-codes-button";
import { formatDate, fullName, tipoDocumentoLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { changeDocumentoEstado, generateTitulo } from "@/server/actions/director";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const titleTypes = [TipoDocumento.TITULO_AUXILIAR_TECNICO, TipoDocumento.TITULO_TECNICO];

const errorMessages: Record<string, string> = {
  "titulo-incompleto": "No se puede generar el titulo: el estudiante aun no completo todos los modulos requeridos.",
  "tipo-titulo-invalido": "El tipo de titulo no corresponde al nivel de formacion del plan de estudios del estudiante.",
  "foto-invalida": "Selecciona una foto válida en formato JPG o PNG.",
  "foto-muy-grande": "La foto supera el tamaño máximo permitido de 5 MB."
};

function titleRequirement(nivelFormacionId: number) {
  if (nivelFormacionId === 1) return { tipo: TipoDocumento.TITULO_AUXILIAR_TECNICO, modulos: 2 };
  if (nivelFormacionId === 2) return { tipo: TipoDocumento.TITULO_TECNICO, modulos: 4 };
  return null;
}

function matchesQuery(values: Array<string | null | undefined>, q: string) {
  if (!q) return true;
  const needle = q.toLowerCase();
  return values.some((value) => String(value ?? "").toLowerCase().includes(needle));
}

export default async function DirectorDocumentosPage({ searchParams }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const params = (await searchParams) ?? {};
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const estado = typeof params.estado === "string" ? params.estado : "";
  const error = typeof params.error === "string" ? params.error : "";
  const existente = typeof params.existente === "string" ? params.existente : "";

  const [titulos, estudiantes] = await Promise.all([
    prisma.documentoAcademico.findMany({
      where: {
        cetproId: user.cetproId,
        tipo: { in: titleTypes },
        ...(estado && Object.values(EstadoDocumento).includes(estado as EstadoDocumento) ? { estado: estado as EstadoDocumento } : {}),
        ...(q
          ? {
              OR: [
                { numeroDocumento: { contains: q, mode: "insensitive" } },
                { nombrePrograma: { contains: q, mode: "insensitive" } },
                { estudiante: { planEstudio: { codigoProgramaCnof: { contains: q, mode: "insensitive" } } } },
                { estudiante: { dni: { contains: q } } },
                { estudiante: { nombres: { contains: q, mode: "insensitive" } } },
                { estudiante: { apellidos: { contains: q, mode: "insensitive" } } }
              ]
            }
          : {})
      },
      include: { estudiante: true, periodoAcademico: true },
      orderBy: { fechaEmision: "desc" }
    }),
    prisma.estudiante.findMany({
      where: { cetproId: user.cetproId, estado: true },
      include: {
        planEstudio: {
          include: {
            nivelFormacion: true,
            modulos: {
              where: { estado: true },
              include: {
                unidades: {
                  where: { estado: true },
                  select: { id: true }
                }
              },
              orderBy: { numeroModulo: "asc" }
            }
          }
        },
        documentos: {
          where: {
            estado: { not: EstadoDocumento.ANULADO },
            tipo: { in: [TipoDocumento.CERTIFICADO, ...titleTypes] }
          },
          select: {
            id: true,
            tipo: true,
            numeroDocumento: true,
            planEstudioModuloId: true,
            estado: true,
            fechaEmision: true,
            codigoRegistroUgel: true,
            codigoResolucionRgr: true
          }
        },
        calificaciones: {
          select: {
            planEstudioModuloUnidadId: true,
            calificacion: true
          }
        }
      },
      orderBy: [{ apellidos: "asc" }, { nombres: "asc" }]
    })
  ]);

  const elegibles = estudiantes
    .map((estudiante) => {
      const requirement = titleRequirement(estudiante.planEstudio.nivelFormacionId);
      if (!requirement) return null;
      const completedModules = Array.from({ length: requirement.modulos }, (_, index) => {
        const numeroModulo = index + 1;
        const modulo = estudiante.planEstudio.modulos.find((item) => item.numeroModulo === numeroModulo);
        if (!modulo || !modulo.unidades.length) return null;
        const certificado = estudiante.documentos.find(
          (documento) => documento.tipo === TipoDocumento.CERTIFICADO && documento.planEstudioModuloId === modulo.id
        );
        const calificaciones = new Set(
          estudiante.calificaciones
            .filter((calificacion) => calificacion.calificacion !== null)
            .map((calificacion) => calificacion.planEstudioModuloUnidadId)
        );
        const notasCompletas = modulo.unidades.every((unidad) => calificaciones.has(unidad.id));
        return certificado || notasCompletas ? modulo : null;
      }).filter(Boolean);
      const titulo = estudiante.documentos.find((documento) => documento.tipo === requirement.tipo);
      const completo = completedModules.length === requirement.modulos;

      if (!completo) return null;
      if (!matchesQuery([
        estudiante.dni,
        estudiante.nombres,
        estudiante.apellidos,
        estudiante.planEstudio.codigoProgramaCnof,
        estudiante.planEstudio.nombrePrograma,
        requirement.tipo
      ], q)) return null;

      return {
        estudiante,
        tipo: requirement.tipo,
        modulosRequeridos: requirement.modulos,
        modulosCompletos: completedModules.length,
        titulo
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <>
      <PageHeader
        title="Titulos"
        description="Alumnos que completaron los modulos requeridos y titulos emitidos por el CETPRO."
      />

      {errorMessages[error] ? (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 shadow-sm">
          <CircleSlash2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{errorMessages[error]}</p>
        </div>
      ) : null}
      {existente ? (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-800 shadow-sm">
          <Eye className="mt-0.5 h-4 w-4 shrink-0" />
          <p>Ese titulo ya fue generado para el estudiante.</p>
        </div>
      ) : null}

      <form className="surface mb-6 grid gap-3 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_220px_auto]">
        <div className="relative">
          <label className="sr-only" htmlFor="titulos-q">Buscar títulos</label>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input id="titulos-q" name="q" defaultValue={q} className="input pl-10" placeholder="Buscar por estudiante, DNI o programa" />
        </div>
        <label className="sr-only" htmlFor="titulos-estado">Filtrar por estado</label>
        <select id="titulos-estado" name="estado" defaultValue={estado} className="input">
          <option value="">Todos los estados</option>
          {Object.values(EstadoDocumento).map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <button className="btn-primary w-full sm:w-auto md:justify-self-auto" type="submit">Filtrar</button>
      </form>

      <section className="surface mb-6 p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Emisión de títulos</p>
            <h2 className="mt-1 text-lg font-bold text-ink-900">Alumnos listos para titulo</h2>
          </div>
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-800 ring-1 ring-inset ring-brand-200">
            {elegibles.length} estudiantes
          </span>
        </div>
        <div className="table-wrap mt-4 shadow-none">
          <table className="table w-full min-w-[900px]">
            <thead>
              <tr>
                <th>Estudiante</th>
                <th>Programa de estudios</th>
                <th>Titulo</th>
                <th>Modulos</th>
                <th>Accion</th>
              </tr>
            </thead>
            <tbody>
              {elegibles.map((row) => (
                <tr key={row.estudiante.id}>
                  <td>
                    <p className="font-semibold text-ink-900">{fullName(row.estudiante)}</p>
                    <p className="text-xs text-ink-500">DNI {row.estudiante.dni}</p>
                  </td>
                  <td>
                    <p className="font-mono text-xs text-ink-500">{row.estudiante.planEstudio.codigoProgramaCnof}</p>
                    <p className="font-semibold text-ink-900">{row.estudiante.planEstudio.nombrePrograma}</p>
                  </td>
                  <td>{tipoDocumentoLabels[row.tipo]}</td>
                  <td className="font-semibold tabular-nums text-ink-900">{row.modulosCompletos}/{row.modulosRequeridos}</td>
                  <td>
                    {row.titulo ? (
                      <div className="flex flex-wrap gap-2">
                        <Link href={`/director/documentos/${row.titulo.id}/docx`} className="btn-secondary">
                          <Download className="h-4 w-4" />
                          DOCX
                        </Link>
                        <StudentPhotoButton
                          estudianteId={row.estudiante.id}
                          estudianteNombre={fullName(row.estudiante)}
                          fotoUrl={row.estudiante.fotoUrl}
                          returnTo="/director/documentos"
                        />
                        <TituloCodesButton
                          documentoId={row.titulo.id}
                          numeroDocumento={row.titulo.numeroDocumento}
                          codigoRegistroUgel={row.titulo.codigoRegistroUgel}
                          codigoResolucionRgr={row.titulo.codigoResolucionRgr}
                        />
                        <span className="inline-flex min-h-11 items-center rounded-lg bg-ink-50 px-3 py-2 font-mono text-xs font-semibold text-ink-600 ring-1 ring-inset ring-ink-100">{row.titulo.numeroDocumento}</span>
                      </div>
                    ) : (
                      <form action={generateTitulo}>
                        <input type="hidden" name="estudianteId" value={row.estudiante.id} />
                        <button className="btn-primary" type="submit">
                          <CheckCircle2 className="h-4 w-4" />
                          Generar titulo
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
              {!elegibles.length ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8">
                    <EmptyState title="Sin alumnos listos" description="Cuando un estudiante complete todos los modulos de su plan, aparecera aqui." />
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Historial de emisión</p>
            <h2 className="mt-1 text-lg font-bold text-ink-900">Titulos generados</h2>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold tabular-nums text-ink-600 ring-1 ring-inset ring-ink-200">
            {titulos.length} registrados
          </span>
        </div>
        {titulos.length ? (
          <div className="space-y-4">
            {titulos.map((documento) => (
              <article key={documento.id} className="surface p-4 sm:p-5">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-all font-mono text-base font-bold text-ink-900">{documento.numeroDocumento}</h3>
                      <DocumentStatusBadge estado={documento.estado} />
                    </div>
                    <p className="mt-2 text-[0.6875rem] font-bold uppercase tracking-wider text-ink-500">Codigo de Registro Institucional</p>
                    <p className="mt-2 text-sm leading-6 text-ink-500">
                      {tipoDocumentoLabels[documento.tipo]} / {documento.nombrePrograma} / {formatDate(documento.fechaEmision)}
                    </p>
                    <p className="mt-1 text-sm font-medium text-ink-700">{fullName(documento.estudiante)} - DNI {documento.estudiante.dni}</p>
                  </div>
                  <div className="flex w-full flex-wrap gap-2 border-t border-ink-100 pt-4 lg:w-auto lg:max-w-2xl lg:justify-end lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                    <Link href={`/director/documentos/${documento.id}/docx`} className="btn-secondary">
                      <Download className="h-4 w-4" />
                      DOCX titulo
                    </Link>
                    <StudentPhotoButton
                      estudianteId={documento.estudiante.id}
                      estudianteNombre={fullName(documento.estudiante)}
                      fotoUrl={documento.estudiante.fotoUrl}
                      returnTo="/director/documentos"
                    />
                    <TituloCodesButton
                      documentoId={documento.id}
                      numeroDocumento={documento.numeroDocumento}
                      codigoRegistroUgel={documento.codigoRegistroUgel}
                      codigoResolucionRgr={documento.codigoResolucionRgr}
                    />
                    <form action={changeDocumentoEstado} className="flex">
                      <input type="hidden" name="id" value={documento.id} />
                      <input type="hidden" name="estado" value={EstadoDocumento.VALIDADO} />
                      <button className="btn-secondary" type="submit">
                        <CheckCircle2 className="h-4 w-4" />
                        Validar
                      </button>
                    </form>
                    <form action={changeDocumentoEstado} className="flex">
                      <input type="hidden" name="id" value={documento.id} />
                      <input type="hidden" name="estado" value={EstadoDocumento.OBSERVADO} />
                      <input type="hidden" name="observacion" value="Observado desde panel director" />
                      <button className="btn-secondary" type="submit">
                        <Eye className="h-4 w-4" />
                        Observar
                      </button>
                    </form>
                    <form action={changeDocumentoEstado} className="flex border-l border-ink-200 pl-2">
                      <input type="hidden" name="id" value={documento.id} />
                      <input type="hidden" name="estado" value={EstadoDocumento.ANULADO} />
                      <input type="hidden" name="observacion" value="Anulado desde panel director" />
                      <button className="btn-danger" type="submit">
                        <CircleSlash2 className="h-4 w-4" />
                        Anular
                      </button>
                    </form>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="Sin titulos generados" description="Genera un titulo desde la lista de alumnos listos." />
        )}
      </section>
    </>
  );
}
