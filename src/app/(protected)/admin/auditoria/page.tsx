import { Rol } from "@prisma/client";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { formatDate, fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function AdminAuditoriaPage() {
  await requireUser([Rol.ADMINISTRADOR]);
  const registros = await prisma.auditoria.findMany({
    include: { usuario: true },
    orderBy: { createdAt: "desc" },
    take: 200
  });

  return (
    <>
      <PageHeader title="Auditoria" description="Ultimas acciones importantes del sistema." />
      {registros.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Usuario</th>
                <th>Accion</th>
                <th>Tabla</th>
                <th>Registro</th>
                <th>Detalle</th>
              </tr>
            </thead>
            <tbody>
              {registros.map((item) => (
                <tr key={item.id}>
                  <td>{formatDate(item.createdAt)}</td>
                  <td>{fullName(item.usuario)}</td>
                  <td className="font-semibold text-ink-900">{item.accion}</td>
                  <td>{item.tablaAfectada}</td>
                  <td className="font-mono text-xs">{item.registroId}</td>
                  <td className="max-w-lg text-xs text-ink-500">{item.detalle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin auditoria registrada" />
      )}
    </>
  );
}
