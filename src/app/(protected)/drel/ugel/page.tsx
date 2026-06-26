import { Rol } from "@prisma/client";

import { StatusBadge } from "@/components/badge";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function DrelUgelPage() {
  await requireUser([Rol.ESPECIALISTA_DREL]);
  const ugeles = await prisma.ugel.findMany({
    include: { _count: { select: { cetpros: true, usuarios: true } } },
    orderBy: { nombre: "asc" }
  });

  return (
    <>
      <PageHeader title="UGEL regionales" description="Vista consolidada de UGEL registradas." />
      {ugeles.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>UGEL</th>
                <th>Provincia</th>
                <th>CETPRO</th>
                <th>Usuarios</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {ugeles.map((ugel) => (
                <tr key={ugel.id}>
                  <td className="font-medium text-ink-900">{ugel.nombre}</td>
                  <td>{ugel.provincia}</td>
                  <td>{ugel._count.cetpros}</td>
                  <td>{ugel._count.usuarios}</td>
                  <td><StatusBadge active={ugel.estado} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin UGEL registradas" />
      )}
    </>
  );
}
