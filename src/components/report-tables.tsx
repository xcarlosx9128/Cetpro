import type { DocumentoAcademico, Estudiante } from "@prisma/client";

import { DocumentStatusBadge, StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { formatDate, fullName, tipoDocumentoLabels } from "@/lib/format";

type DocumentRow = DocumentoAcademico & {
  estudiante: { dni: string; nombres: string; apellidos: string };
  cetpro: { nombre: string; ugel: { nombre: string } };
  periodoAcademico: { nombre: string };
};

type StudentRow = Estudiante & {
  cetpro: { nombre: string; ugel: { nombre: string } };
  planEstudio: { codigoProgramaCnof: string; nombrePrograma: string };
  _count: { documentos: number };
};

export function DocumentReportTable({ documentos }: { documentos: DocumentRow[] }) {
  if (!documentos.length) return <EmptyState title="Sin documentos" description="No hay resultados con los filtros actuales." />;

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Estudiante</th>
            <th>Codigo de Registro Institucional</th>
            <th>Tipo</th>
            <th>Modulo</th>
            <th>Periodo</th>
            <th>CETPRO</th>
            <th>UGEL</th>
            <th>Emision</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {documentos.map((documento) => (
            <tr key={documento.id}>
              <td>
                <p className="font-medium text-ink-900">{fullName(documento.estudiante)}</p>
                <p className="text-xs text-ink-500">DNI {documento.estudiante.dni}</p>
              </td>
              <td>{documento.numeroDocumento}</td>
              <td>{tipoDocumentoLabels[documento.tipo]}</td>
              <td>
                <p>{documento.modulo ?? "-"}</p>
                {documento.nombreModulo ? <p className="text-xs text-ink-500">{documento.nombreModulo}</p> : null}
              </td>
              <td>{documento.periodoAcademico.nombre}</td>
              <td>{documento.cetpro.nombre}</td>
              <td>{documento.cetpro.ugel.nombre}</td>
              <td>{formatDate(documento.fechaEmision)}</td>
              <td><DocumentStatusBadge estado={documento.estado} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StudentReportTable({ estudiantes }: { estudiantes: StudentRow[] }) {
  if (!estudiantes.length) return <EmptyState title="Sin estudiantes" description="No hay resultados con los filtros actuales." />;

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Estudiante</th>
            <th>DNI</th>
            <th>Programa</th>
            <th>CETPRO</th>
            <th>UGEL</th>
            <th>Documentos</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {estudiantes.map((estudiante) => (
            <tr key={estudiante.id}>
              <td className="font-medium text-ink-900">{fullName(estudiante)}</td>
              <td>{estudiante.dni}</td>
              <td>
                <p className="font-mono text-xs font-semibold text-ink-500">{estudiante.planEstudio.codigoProgramaCnof}</p>
                <p>{estudiante.planEstudio.nombrePrograma}</p>
              </td>
              <td>{estudiante.cetpro.nombre}</td>
              <td>{estudiante.cetpro.ugel.nombre}</td>
              <td>{estudiante._count.documentos}</td>
              <td><StatusBadge active={estudiante.estado} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
