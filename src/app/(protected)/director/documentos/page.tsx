import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";
import { CheckCircle2, CircleSlash2, Eye, Plus, Save, Search } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DocumentStatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { estadoDocumentoLabels, formatDate, formatDateInput, fullName, tipoDocumentoLabels } from "@/lib/format";
import { isCertificationWindowActive } from "@/lib/periodos";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { changeDocumentoEstado, updateDocumento } from "@/server/actions/director";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DirectorDocumentosPage({ searchParams }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const params = (await searchParams) ?? {};
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const estado = typeof params.estado === "string" ? params.estado : "";
  const tipo = typeof params.tipo === "string" ? params.tipo : "";
  const error = typeof params.error === "string" ? params.error : "";

  const [documentos, estudiantes, periodos] = await Promise.all([
    prisma.documentoAcademico.findMany({
      where: {
        cetproId: user.cetproId,
        ...(estado && Object.values(EstadoDocumento).includes(estado as EstadoDocumento) ? { estado: estado as EstadoDocumento } : {}),
        ...(tipo && Object.values(TipoDocumento).includes(tipo as TipoDocumento) ? { tipo: tipo as TipoDocumento } : {}),
        ...(q
          ? {
              OR: [
                { numeroDocumento: { contains: q, mode: "insensitive" } },
                { nombrePrograma: { contains: q, mode: "insensitive" } },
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
      include: { programaEstudio: true },
      orderBy: [{ apellidos: "asc" }, { nombres: "asc" }]
    }),
    prisma.periodoAcademico.findMany({ where: { estado: true }, orderBy: { fechaInicio: "desc" } })
  ]);
  const periodosActivos = periodos.filter(isCertificationWindowActive);

  return (
    <>
      <PageHeader
        title="Certificaciones"
        description="Registro, edicion, validacion y anulacion de certificados y titulos."
        action={
          <Link href="/director/documentos/nuevo" className="btn-primary">
            <Plus className="h-4 w-4" />
            Nueva
          </Link>
        }
      />
      {error === "periodo-cerrado" ? (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          El periodo seleccionado no esta habilitado para ingreso de certificaciones.
        </div>
      ) : null}

      <form className="mb-4 grid gap-2 md:grid-cols-[1fr_220px_220px_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
          <input name="q" defaultValue={q} className="input pl-9" placeholder="Buscar por estudiante, DNI o certificacion" />
        </div>
        <select name="tipo" defaultValue={tipo} className="input">
          <option value="">Todos los tipos</option>
          {Object.values(TipoDocumento).map((item) => <option key={item} value={item}>{tipoDocumentoLabels[item]}</option>)}
        </select>
        <select name="estado" defaultValue={estado} className="input">
          <option value="">Todos los estados</option>
          {Object.values(EstadoDocumento).map((item) => <option key={item} value={item}>{estadoDocumentoLabels[item]}</option>)}
        </select>
        <button className="btn-secondary" type="submit">Filtrar</button>
      </form>

      {documentos.length ? (
        <div className="space-y-4">
          {documentos.map((documento) => (
            <article key={documento.id} className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-ink-900">{documento.numeroDocumento}</h2>
                    <DocumentStatusBadge estado={documento.estado} />
                  </div>
                  <p className="mt-1 text-sm text-ink-500">
                    {tipoDocumentoLabels[documento.tipo]} / {documento.nombrePrograma} / {formatDate(documento.fechaEmision)}
                  </p>
                  <p className="mt-1 text-sm font-medium text-ink-700">{fullName(documento.estudiante)} - DNI {documento.estudiante.dni}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <form action={changeDocumentoEstado}>
                    <input type="hidden" name="id" value={documento.id} />
                    <input type="hidden" name="estado" value={EstadoDocumento.VALIDADO} />
                    <button className="btn-secondary" type="submit">
                      <CheckCircle2 className="h-4 w-4" />
                      Validar
                    </button>
                  </form>
                  <form action={changeDocumentoEstado}>
                    <input type="hidden" name="id" value={documento.id} />
                    <input type="hidden" name="estado" value={EstadoDocumento.OBSERVADO} />
                    <input type="hidden" name="observacion" value="Observado desde panel director" />
                    <button className="btn-secondary" type="submit">
                      <Eye className="h-4 w-4" />
                      Observar
                    </button>
                  </form>
                  <form action={changeDocumentoEstado}>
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

              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-semibold text-brand-700">Editar certificacion</summary>
                <form action={updateDocumento} className="mt-4 grid gap-3 md:grid-cols-2">
                  <input type="hidden" name="id" value={documento.id} />
                  <div className="md:col-span-2">
                    <label className="label">Estudiante</label>
                    <select name="estudianteId" defaultValue={documento.estudianteId} className="input mt-1" required>
                      {estudiantes.map((estudiante) => (
                        <option key={estudiante.id} value={estudiante.id}>
                          {fullName(estudiante)} - {estudiante.dni} - {estudiante.programaEstudio.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Periodo</label>
                    <select name="periodoAcademicoId" defaultValue={documento.periodoAcademicoId} className="input mt-1" required>
                      {periodosActivos.some((periodo) => periodo.id === documento.periodoAcademicoId) ? null : (
                        <option value={documento.periodoAcademicoId}>{documento.periodoAcademico.nombre} (cerrado)</option>
                      )}
                      {periodosActivos.map((periodo) => <option key={periodo.id} value={periodo.id}>{periodo.nombre}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Tipo</label>
                    <select name="tipo" defaultValue={documento.tipo} className="input mt-1" required>
                      {Object.values(TipoDocumento).map((item) => <option key={item} value={item}>{tipoDocumentoLabels[item]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Numero de certificacion</label>
                    <input name="numeroDocumento" defaultValue={documento.numeroDocumento} className="input mt-1" required />
                  </div>
                  <div>
                    <label className="label">Programa</label>
                    <input name="nombrePrograma" defaultValue={documento.nombrePrograma} className="input mt-1" required />
                  </div>
                  <div>
                    <label className="label">Fecha de emision</label>
                    <input name="fechaEmision" type="date" defaultValue={formatDateInput(documento.fechaEmision)} className="input mt-1" required />
                  </div>
                  <div>
                    <label className="label">Estado</label>
                    <select name="estado" defaultValue={documento.estado} className="input mt-1" required>
                      {Object.values(EstadoDocumento).map((item) => <option key={item} value={item}>{estadoDocumentoLabels[item]}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="label">URL de archivo</label>
                    <input name="archivoUrl" defaultValue={documento.archivoUrl ?? ""} className="input mt-1" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="label">Observacion</label>
                    <textarea name="observacion" defaultValue={documento.observacion ?? ""} className="input mt-1 min-h-24" />
                  </div>
                  <button className="btn-primary md:col-span-2" type="submit">
                    <Save className="h-4 w-4" />
                    Guardar certificacion
                  </button>
                </form>
              </details>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState title="Sin certificaciones" description="Registra certificaciones o ajusta los filtros." />
      )}
    </>
  );
}
