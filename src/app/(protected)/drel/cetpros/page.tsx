import { Rol } from "@prisma/client";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function DrelCetprosPage() {
  await requireUser([Rol.ESPECIALISTA_DREL]);
  const cetpros = await prisma.cetpro.findMany({
    where: { estado: true },
    include: {
      ugel: true,
      _count: { select: { estudiantes: true, documentos: true, ciclos: true } }
    },
    orderBy: [{ ugel: { nombre: "asc" } }, { nombre: "asc" }]
  });

  return (
    <>
      <PageHeader title="CETPRO regionales" description="Vista consolidada de CETPRO asociados a todas las UGEL." />
      {cetpros.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Codigo</th>
                <th>CETPRO</th>
                <th>UGEL</th>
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
                  <td>{cetpro.ugel.nombre}</td>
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
        <EmptyState title="Sin CETPRO registrados" />
      )}
    </>
  );
}
