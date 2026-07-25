import { TipoDocumento } from "@prisma/client";

import { cetproScope, documentoScope, estudianteScope } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/session";

export async function getDashboardStats(user: CurrentUser) {
  const documentoWhere = documentoScope(user);
  const cetproWhere = cetproScope(user);

  const [
    totalCetpro,
    totalEstudiantes,
    totalCertificados,
    totalTitulos,
    certificadosTecnicos,
    certificadosAuxiliaresTecnicos
  ] = await Promise.all([
    prisma.cetpro.count({ where: { AND: [cetproWhere, { estado: true }] } }),
    prisma.estudiante.count({ where: estudianteScope(user) }),
    prisma.documentoAcademico.count({
      where: { AND: [documentoWhere, { tipo: TipoDocumento.CERTIFICADO }] }
    }),
    prisma.documentoAcademico.count({
      where: {
        AND: [
          documentoWhere,
          { tipo: { in: [TipoDocumento.TITULO_AUXILIAR_TECNICO, TipoDocumento.TITULO_TECNICO] } }
        ]
      }
    }),
    prisma.documentoAcademico.count({
      where: { AND: [documentoWhere, { tipo: TipoDocumento.TITULO_TECNICO }] }
    }),
    prisma.documentoAcademico.count({
      where: { AND: [documentoWhere, { tipo: TipoDocumento.TITULO_AUXILIAR_TECNICO }] }
    })
  ]);

  return {
    totalCetpro,
    totalEstudiantes,
    totalCertificados,
    totalTitulos,
    certificadosTecnicos,
    certificadosAuxiliaresTecnicos
  };
}
