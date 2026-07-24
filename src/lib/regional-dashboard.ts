import { Prisma, type EstadoDocumento, type TipoDocumento } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export type RegionalUgel = {
  id: string;
  nombre: string;
  provincia: string;
};

export type RegionalCetpro = {
  id: string;
  ugelId: string;
  nombre: string;
  codigoModular: string;
  estudiantes: number;
};

export type RegionalPeriod = {
  id: string;
  nombre: string;
  fechaInicio: string;
  fechaFin: string;
};

export type RegionalDocumentAggregate = {
  cetproId: string;
  periodoAcademicoId: string;
  tipo: TipoDocumento;
  estado: EstadoDocumento;
  total: number;
};

export type RegionalTimelineAggregate = RegionalDocumentAggregate & {
  mes: string;
};

export type RegionalDashboardData = {
  generadoEn: string;
  ugeles: RegionalUgel[];
  cetpros: RegionalCetpro[];
  periodos: RegionalPeriod[];
  documentos: RegionalDocumentAggregate[];
  lineaTiempo: RegionalTimelineAggregate[];
};

type TimelineQueryRow = {
  mes: string;
  cetproId: string;
  periodoAcademicoId: string;
  tipo: TipoDocumento;
  estado: EstadoDocumento;
  total: number;
};

export async function getRegionalDashboardData(): Promise<RegionalDashboardData> {
  const [ugeles, cetpros, periodos, estudiantesAgrupados, documentosAgrupados, lineaTiempo] = await Promise.all([
    prisma.ugel.findMany({
      where: { estado: true },
      select: { id: true, nombre: true, provincia: true },
      orderBy: { nombre: "asc" }
    }),
    prisma.cetpro.findMany({
      where: { estado: true, ugel: { estado: true } },
      select: { id: true, ugelId: true, nombre: true, codigoModular: true },
      orderBy: [{ ugel: { nombre: "asc" } }, { nombre: "asc" }]
    }),
    prisma.periodoAcademico.findMany({
      select: { id: true, nombre: true, fechaInicio: true, fechaFin: true },
      orderBy: { fechaInicio: "desc" }
    }),
    prisma.estudiante.groupBy({
      by: ["cetproId"],
      where: { estado: true, cetpro: { estado: true, ugel: { estado: true } } },
      _count: { _all: true }
    }),
    prisma.documentoAcademico.groupBy({
      by: ["cetproId", "periodoAcademicoId", "tipo", "estado"],
      where: { cetpro: { estado: true, ugel: { estado: true } } },
      _count: { _all: true }
    }),
    prisma.$queryRaw<TimelineQueryRow[]>(Prisma.sql`
      SELECT
        TO_CHAR(DATE_TRUNC('month', documento."fechaEmision"), 'YYYY-MM') AS "mes",
        documento."cetproId" AS "cetproId",
        documento."periodoAcademicoId" AS "periodoAcademicoId",
        documento."tipo" AS "tipo",
        documento."estado" AS "estado",
        COUNT(*)::integer AS "total"
      FROM "DocumentoAcademico" AS documento
      INNER JOIN "Cetpro" AS cetpro ON cetpro."id" = documento."cetproId"
      INNER JOIN "Ugel" AS ugel ON ugel."id" = cetpro."ugelId"
      WHERE cetpro."estado" = TRUE AND ugel."estado" = TRUE
      GROUP BY
        DATE_TRUNC('month', documento."fechaEmision"),
        documento."cetproId",
        documento."periodoAcademicoId",
        documento."tipo",
        documento."estado"
      ORDER BY DATE_TRUNC('month', documento."fechaEmision") ASC
    `)
  ]);

  const estudiantesPorCetpro = new Map(
    estudiantesAgrupados.map((item) => [item.cetproId, item._count._all])
  );

  return {
    generadoEn: new Date().toISOString(),
    ugeles,
    cetpros: cetpros.map((cetpro) => ({
      ...cetpro,
      estudiantes: estudiantesPorCetpro.get(cetpro.id) ?? 0
    })),
    periodos: periodos.map((periodo) => ({
      ...periodo,
      fechaInicio: periodo.fechaInicio.toISOString(),
      fechaFin: periodo.fechaFin.toISOString()
    })),
    documentos: documentosAgrupados.map((item) => ({
      cetproId: item.cetproId,
      periodoAcademicoId: item.periodoAcademicoId,
      tipo: item.tipo,
      estado: item.estado,
      total: item._count._all
    })),
    lineaTiempo
  };
}
