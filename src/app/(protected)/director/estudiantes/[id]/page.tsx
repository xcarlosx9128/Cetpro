import { Rol } from "@prisma/client";
import { Power, QrCode, Save } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DocumentStatusBadge, StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { estadoDocumentoLabels, formatDate, formatDateInput, fullName, tipoDocumentoLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { toggleEstudiante, updateEstudiante } from "@/server/actions/director";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EstudianteDetallePage({ params }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const { id } = await params;

  const [estudiante, programas] = await Promise.all([
    prisma.estudiante.findFirst({
      where: { id, cetproId: user.cetproId },
      include: {
        programaEstudio: true,
        documentos: {
          include: { periodoAcademico: true },
          orderBy: { fechaEmision: "desc" }
        }
      }
    }),
    prisma.programaEstudio.findMany({
      where: { cetproId: user.cetproId, estado: true },
      orderBy: { nombre: "asc" }
    })
  ]);

  if (!estudiante) notFound();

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

      <section className="mb-6 rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink-900">Datos del estudiante</h2>
          <StatusBadge active={estudiante.estado} />
        </div>
        <form action={updateEstudiante} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={estudiante.id} />
          <div>
            <label className="label">Programa</label>
            <select name="programaEstudioId" defaultValue={estudiante.programaEstudioId} className="input mt-1" required>
              {programas.map((programa) => <option key={programa.id} value={programa.id}>{programa.nombre}</option>)}
            </select>
          </div>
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
          <div className="flex items-end gap-2">
            <button className="btn-primary" type="submit">
              <Save className="h-4 w-4" />
              Guardar
            </button>
          </div>
        </form>
        <form action={toggleEstudiante} className="mt-3">
          <input type="hidden" name="id" value={estudiante.id} />
          <button className="btn-secondary" type="submit">
            <Power className="h-4 w-4" />
            {estudiante.estado ? "Desactivar estudiante" : "Activar estudiante"}
          </button>
        </form>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink-900">Certificaciones</h2>
          <Link href={`/director/documentos/nuevo?estudianteId=${estudiante.id}`} className="btn-secondary">Nueva certificacion</Link>
        </div>
        {estudiante.documentos.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Numero</th>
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
          <EmptyState title="Sin certificaciones" />
        )}
      </section>
    </>
  );
}
