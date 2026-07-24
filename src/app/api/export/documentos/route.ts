import { NextResponse } from "next/server";

import { formatDate, fullName, tipoDocumentoLabels, estadoDocumentoLabels } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { normalizeFilters, reportDocumentoWhere } from "@/lib/reports";
import { getCurrentUser } from "@/lib/session";

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replaceAll("\"", "\"\"")}"`;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "No autorizado" }, { status: 401 });

  const url = new URL(request.url);
  const filters = normalizeFilters(Object.fromEntries(url.searchParams.entries()));
  const documentos = await prisma.documentoAcademico.findMany({
    where: reportDocumentoWhere(user, filters),
    include: {
      estudiante: { include: { planEstudio: true } },
      cetpro: { include: { ugel: true } },
      periodoAcademico: true
    },
    orderBy: { fechaEmision: "desc" },
    take: 5000
  });

  const rows = [
    ["Estudiante", "DNI", "Tipo", "Codigo de Registro Institucional", "Codigo programa", "Programa", "Modulo", "Nombre modulo", "Periodo", "Fecha emision", "Estado", "CETPRO", "UGEL"],
    ...documentos.map((documento) => [
      fullName(documento.estudiante),
      documento.estudiante.dni,
      tipoDocumentoLabels[documento.tipo],
      documento.numeroDocumento,
      documento.estudiante.planEstudio.codigoProgramaCnof,
      documento.nombrePrograma,
      documento.modulo,
      documento.nombreModulo,
      documento.periodoAcademico.nombre,
      formatDate(documento.fechaEmision),
      estadoDocumentoLabels[documento.estado],
      documento.cetpro.nombre,
      documento.cetpro.ugel.nombre
    ])
  ];

  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"documentos-cetpro.csv\""
    }
  });
}
