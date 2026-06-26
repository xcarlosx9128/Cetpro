import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function DrelLineaBasePage() {
  await requireUser([Rol.ESPECIALISTA_DREL]);
  const cetpros = await prisma.cetpro.findMany({
    include: { ugel: true },
    orderBy: [{ ugel: { nombre: "asc" } }, { nombre: "asc" }]
  });

  const rows = await Promise.all(
    cetpros.map(async (cetpro) => {
      const [certificados, titulos, validados, pendientes] = await Promise.all([
        prisma.documentoAcademico.count({ where: { cetproId: cetpro.id, tipo: TipoDocumento.CERTIFICADO } }),
        prisma.documentoAcademico.count({
          where: {
            cetproId: cetpro.id,
            tipo: { in: [TipoDocumento.TITULO_AUXILIAR_TECNICO, TipoDocumento.TITULO_TECNICO] }
          }
        }),
        prisma.documentoAcademico.count({ where: { cetproId: cetpro.id, estado: EstadoDocumento.VALIDADO } }),
        prisma.documentoAcademico.count({
          where: { cetproId: cetpro.id, estado: { in: [EstadoDocumento.BORRADOR, EstadoDocumento.OBSERVADO] } }
        })
      ]);
      return { cetpro, certificados, titulos, validados, pendientes };
    })
  );

  return (
    <>
      <PageHeader title="Linea base" description="Resumen regional de certificados, titulos y avance de validacion por CETPRO." />
      {rows.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>UGEL</th>
                <th>CETPRO</th>
                <th>Certificados</th>
                <th>Titulos</th>
                <th>Validados</th>
                <th>Pendientes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.cetpro.id}>
                  <td>{row.cetpro.ugel.nombre}</td>
                  <td className="font-medium text-ink-900">{row.cetpro.nombre}</td>
                  <td>{row.certificados}</td>
                  <td>{row.titulos}</td>
                  <td>{row.validados}</td>
                  <td>{row.pendientes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin CETPRO registrados" />
      )}
    </>
  );
}
