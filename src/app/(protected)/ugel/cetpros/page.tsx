import { Rol } from "@prisma/client";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function UgelCetprosPage() {
  const user = await requireUser([Rol.ESPECIALISTA_UGEL]);
  const cetpros = await prisma.cetpro.findMany({
    where: { ugelId: user.ugelId ?? "__sin_acceso__", estado: true },
    include: {
      _count: { select: { estudiantes: true, documentos: true, ciclos: true } }
    },
    orderBy: { nombre: "asc" }
  });

  return (
    <>
      <PageHeader title="CETPRO de la UGEL" description="Vista de lectura de instituciones bajo la jurisdiccion asignada." />
      {cetpros.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Codigo</th>
                <th>CETPRO</th>
                <th>Ubicacion</th>
                <th>Ciclos</th>
                <th>Estudiantes</th>
                <th>Documentos</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {cetpros.map((cetpro) => (
                <tr key={cetpro.id}>
                  <td className="font-mono text-xs">{cetpro.codigoModular}</td>
                  <td className="font-medium text-ink-900">{cetpro.nombre}</td>
                  <td>{cetpro.distrito}, {cetpro.provincia}</td>
                  <td>{cetpro._count.ciclos}</td>
                  <td>{cetpro._count.estudiantes}</td>
                  <td>{cetpro._count.documentos}</td>
                  <td><StatusBadge active={cetpro.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin CETPRO asignados" />
      )}
    </>
  );
}
