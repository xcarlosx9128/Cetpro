import { Rol } from "@prisma/client";

import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export default async function DirectorProgramasPage() {
  await requireUser([Rol.DIRECTOR]);

  const planes = await prisma.planEstudio.findMany({
    where: { estado: true },
    include: {
      nivelFormacion: true,
      actividad: true,
      modulos: {
        where: { estado: true },
        orderBy: { numeroModulo: "asc" }
      }
    },
    orderBy: [{ nivelFormacionId: "asc" }, { codigoProgramaCnof: "asc" }]
  });

  return (
    <>
      <PageHeader
        title="Plan de estudios"
        description="Catalogo oficial CNOF. La apertura por CETPRO se configura desde el ciclo academico."
      />

      {planes.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Codigo CNOF</th>
                <th>Codigo base</th>
                <th>Nivel</th>
                <th>Correlativo</th>
                <th>Programa</th>
                <th>Modulos</th>
                <th>Actividad economica</th>
              </tr>
            </thead>
            <tbody>
              {planes.map((plan) => (
                <tr key={plan.codigoProgramaCnof}>
                  <td className="font-mono text-sm font-semibold text-ink-900">{plan.codigoProgramaCnof}</td>
                  <td>{plan.codigoBase}</td>
                  <td>{plan.nivelFormacion.nombre}</td>
                  <td>{plan.correlativoPrograma}</td>
                  <td className="font-medium text-ink-900">{plan.nombrePrograma}</td>
                  <td>
                    {plan.modulos.length ? (
                      <div className="space-y-1">
                        {plan.modulos.map((modulo) => (
                          <p key={modulo.id}>
                            <span className="font-semibold">M{modulo.numeroModulo}</span> - {modulo.nombreModulo}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <span className="text-ink-400">Pendiente</span>
                    )}
                  </td>
                  <td>{plan.actividad.actividadEconomica}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState title="Sin planes de estudio" />
      )}
    </>
  );
}
