import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";
import { Save } from "lucide-react";
import { notFound } from "next/navigation";

import { CertificationWindowAlert } from "@/components/certification-window-alert";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { estadoDocumentoLabels, fullName, tipoDocumentoLabels } from "@/lib/format";
import { isCertificationWindowActive } from "@/lib/periodos";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createDocumento } from "@/server/actions/director";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function NuevoDocumentoPage({ searchParams }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const params = (await searchParams) ?? {};
  const selectedStudent = typeof params.estudianteId === "string" ? params.estudianteId : "";
  const error = typeof params.error === "string" ? params.error : "";

  const [estudiantes, periodos] = await Promise.all([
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
      <PageHeader title="Nueva certificacion" description="Registra certificados o titulos asociados al estudiante, CETPRO y periodo." />
      {error === "periodo-cerrado" ? (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          El periodo seleccionado no esta habilitado para ingreso de certificaciones.
        </div>
      ) : null}
      <div className="mb-5">
        <CertificationWindowAlert periodos={periodosActivos} showAction={false} />
      </div>
      {!periodosActivos.length ? (
        <EmptyState
          title="Ingreso de certificaciones cerrado"
          description="No hay periodos habilitados. El administrador debe configurar un periodo cuyo plazo de ingreso este activo."
        />
      ) : (
      <section className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <form action={createDocumento} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="label">Estudiante</label>
            <select name="estudianteId" defaultValue={selectedStudent} className="input mt-1" required>
              <option value="">Seleccionar</option>
              {estudiantes.map((estudiante) => (
                <option key={estudiante.id} value={estudiante.id}>
                  {fullName(estudiante)} - {estudiante.dni} - {estudiante.programaEstudio.nombre}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Periodo</label>
            <select name="periodoAcademicoId" className="input mt-1" required>
              <option value="">Seleccionar</option>
              {periodosActivos.map((periodo) => <option key={periodo.id} value={periodo.id}>{periodo.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Tipo</label>
            <select name="tipo" className="input mt-1" required>
              {Object.values(TipoDocumento).map((tipo) => <option key={tipo} value={tipo}>{tipoDocumentoLabels[tipo]}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Numero de certificacion</label>
            <input name="numeroDocumento" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Nombre del programa</label>
            <input name="nombrePrograma" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Fecha de emision</label>
            <input name="fechaEmision" type="date" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Estado</label>
            <select name="estado" defaultValue={EstadoDocumento.BORRADOR} className="input mt-1" required>
              {Object.values(EstadoDocumento).map((estado) => <option key={estado} value={estado}>{estadoDocumentoLabels[estado]}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="label">URL de archivo</label>
            <input name="archivoUrl" className="input mt-1" placeholder="Opcional" />
          </div>
          <div className="md:col-span-2">
            <label className="label">Observacion</label>
            <textarea name="observacion" className="input mt-1 min-h-24" />
          </div>
          <div className="md:col-span-2">
            <button className="btn-primary" type="submit">
              <Save className="h-4 w-4" />
              Guardar certificacion
            </button>
          </div>
        </form>
      </section>
      )}
    </>
  );
}
