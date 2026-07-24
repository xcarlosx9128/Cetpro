import { EstadoDocumento, Prisma, TipoDocumento } from "@prisma/client";

import { documentoScope, estudianteScope } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/session";

export type ReportFilters = {
  ugelId?: string;
  cetproId?: string;
  periodoAcademicoId?: string;
  codigoProgramaCnof?: string;
  tipo?: string;
  estado?: string;
  q?: string;
};

export function normalizeFilters(searchParams: Record<string, string | string[] | undefined>) {
  const get = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  return {
    ugelId: get("ugelId") || undefined,
    cetproId: get("cetproId") || undefined,
    periodoAcademicoId: get("periodoAcademicoId") || undefined,
    codigoProgramaCnof: get("codigoProgramaCnof") || undefined,
    tipo: get("tipo") || undefined,
    estado: get("estado") || undefined,
    q: get("q") || undefined
  } satisfies ReportFilters;
}

export function reportDocumentoWhere(user: CurrentUser, filters: ReportFilters): Prisma.DocumentoAcademicoWhereInput {
  const and: Prisma.DocumentoAcademicoWhereInput[] = [documentoScope(user)];

  if (filters.ugelId) and.push({ cetpro: { ugelId: filters.ugelId } });
  if (filters.cetproId) and.push({ cetproId: filters.cetproId });
  if (filters.periodoAcademicoId) and.push({ periodoAcademicoId: filters.periodoAcademicoId });
  if (filters.tipo && Object.values(TipoDocumento).includes(filters.tipo as TipoDocumento)) {
    and.push({ tipo: filters.tipo as TipoDocumento });
  }
  if (filters.estado && Object.values(EstadoDocumento).includes(filters.estado as EstadoDocumento)) {
    and.push({ estado: filters.estado as EstadoDocumento });
  }
  if (filters.codigoProgramaCnof) {
    and.push({ estudiante: { codigoProgramaCnof: filters.codigoProgramaCnof } });
  }
  if (filters.q) {
    and.push({
      OR: [
        { numeroDocumento: { contains: filters.q, mode: "insensitive" } },
        { estudiante: { planEstudio: { codigoProgramaCnof: { contains: filters.q, mode: "insensitive" } } } },
        { estudiante: { planEstudio: { nombrePrograma: { contains: filters.q, mode: "insensitive" } } } },
        { estudiante: { dni: { contains: filters.q } } },
        { estudiante: { nombres: { contains: filters.q, mode: "insensitive" } } },
        { estudiante: { apellidos: { contains: filters.q, mode: "insensitive" } } }
      ]
    });
  }

  return { AND: and };
}

export function reportEstudianteWhere(user: CurrentUser, filters: ReportFilters): Prisma.EstudianteWhereInput {
  const and: Prisma.EstudianteWhereInput[] = [estudianteScope(user)];
  if (filters.ugelId) and.push({ cetpro: { ugelId: filters.ugelId } });
  if (filters.cetproId) and.push({ cetproId: filters.cetproId });
  if (filters.codigoProgramaCnof) and.push({ codigoProgramaCnof: filters.codigoProgramaCnof });
  if (filters.q) {
    and.push({
      OR: [
        { dni: { contains: filters.q } },
        { nombres: { contains: filters.q, mode: "insensitive" } },
        { apellidos: { contains: filters.q, mode: "insensitive" } },
        { planEstudio: { codigoProgramaCnof: { contains: filters.q, mode: "insensitive" } } },
        { planEstudio: { nombrePrograma: { contains: filters.q, mode: "insensitive" } } }
      ]
    });
  }
  return { AND: and };
}

export async function getReportOptions(user: CurrentUser) {
  const [ugeles, cetpros, periodos, programas] = await Promise.all([
    prisma.ugel.findMany({ where: user.rol === "ESPECIALISTA_UGEL" ? { id: user.ugelId ?? "" } : {}, orderBy: { nombre: "asc" } }),
    prisma.cetpro.findMany({ where: user.rol === "ESPECIALISTA_UGEL" ? { ugelId: user.ugelId ?? "" } : user.rol === "DIRECTOR" ? { id: user.cetproId ?? "" } : {}, orderBy: { nombre: "asc" } }),
    prisma.periodoAcademico.findMany({ orderBy: { fechaInicio: "desc" } }),
    prisma.planEstudio.findMany({ where: { estado: true }, orderBy: { codigoProgramaCnof: "asc" } })
  ]);

  return { ugeles, cetpros, periodos, programas };
}

export async function getDocumentReport(user: CurrentUser, filters: ReportFilters) {
  return prisma.documentoAcademico.findMany({
    where: reportDocumentoWhere(user, filters),
    include: {
      estudiante: true,
      cetpro: { include: { ugel: true } },
      periodoAcademico: true
    },
    orderBy: { fechaEmision: "desc" },
    take: 200
  });
}

export async function getStudentReport(user: CurrentUser, filters: ReportFilters) {
  return prisma.estudiante.findMany({
    where: reportEstudianteWhere(user, filters),
    include: {
      cetpro: { include: { ugel: true } },
      planEstudio: true,
      _count: {
        select: {
          documentos: true
        }
      }
    },
    orderBy: [{ apellidos: "asc" }, { nombres: "asc" }],
    take: 200
  });
}
