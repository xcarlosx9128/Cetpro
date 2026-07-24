import { TipoDocumento, type Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type CetproCertificationRow = {
  cetproId: string;
  cetproNombre: string;
  ugelNombre: string;
  auxiliarTecnico: number;
  tecnico: number;
};

export async function getCetproCertificationRows(cetproWhere: Prisma.CetproWhereInput = {}) {
  const [cetpros, grouped] = await Promise.all([
    prisma.cetpro.findMany({
      where: { ...cetproWhere, estado: true },
      include: { ugel: true },
      orderBy: [{ ugel: { nombre: "asc" } }, { nombre: "asc" }]
    }),
    prisma.documentoAcademico.groupBy({
      by: ["cetproId", "tipo"],
      where: {
        cetpro: { ...cetproWhere, estado: true },
        tipo: {
          in: [TipoDocumento.TITULO_AUXILIAR_TECNICO, TipoDocumento.TITULO_TECNICO]
        }
      },
      _count: { _all: true }
    })
  ]);

  const counts = new Map<string, { auxiliarTecnico: number; tecnico: number }>();
  for (const item of grouped) {
    const current = counts.get(item.cetproId) ?? { auxiliarTecnico: 0, tecnico: 0 };
    if (item.tipo === TipoDocumento.TITULO_AUXILIAR_TECNICO) current.auxiliarTecnico = item._count._all;
    if (item.tipo === TipoDocumento.TITULO_TECNICO) current.tecnico = item._count._all;
    counts.set(item.cetproId, current);
  }

  return cetpros.map((cetpro) => {
    const count = counts.get(cetpro.id) ?? { auxiliarTecnico: 0, tecnico: 0 };
    return {
      cetproId: cetpro.id,
      cetproNombre: cetpro.nombre,
      ugelNombre: cetpro.ugel.nombre,
      auxiliarTecnico: count.auxiliarTecnico,
      tecnico: count.tecnico
    } satisfies CetproCertificationRow;
  });
}
