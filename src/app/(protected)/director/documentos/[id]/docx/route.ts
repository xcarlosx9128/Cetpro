import { Rol } from "@prisma/client";
import { promises as fs } from "fs";
import { notFound } from "next/navigation";
import { NextResponse } from "next/server";
import path from "path";

import { readCetproLogo, readStudentPhoto } from "@/lib/docx-photo";
import {
  renderDocxTemplate,
  replaceDocxDrawingText,
  replaceDocxDrawingWithImage
} from "@/lib/docx-template";
import { isTituloDocumento } from "@/lib/documentos";
import { fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type Params = {
  params: Promise<{ id: string }>;
};

function safeFileName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9.-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function monthName(value: Date) {
  return new Intl.DateTimeFormat("es-PE", { month: "long" }).format(value);
}

function titleLevel(tipo: string) {
  return tipo === "TITULO_TECNICO" ? "T\u00c9CNICO" : "AUXILIAR T\u00c9CNICO";
}

function titleProgram(tipo: string, nombrePrograma: string) {
  return `${titleLevel(tipo)} EN ${nombrePrograma}`.toUpperCase();
}

export async function GET(_request: Request, { params }: Params) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const { id } = await params;

  const documento = await prisma.documentoAcademico.findFirst({
    where: {
      id,
      cetproId: user.cetproId
    },
    include: {
      cetpro: true,
      estudiante: {
        include: {
          planEstudio: true
        }
      }
    }
  });

  if (!documento || !isTituloDocumento(documento.tipo)) notFound();

  const templatePath = path.join(process.cwd(), "public", "templates", "titulo-cetpro.docx");
  const template = await fs.readFile(templatePath);
  const nombreCetpro = documento.cetpro.nombre.replace(/^CETPRO\s+/i, "");
  const fecha = documento.fechaEmision;
  const baseOutput = renderDocxTemplate(
    template,
    {
      "N\u00b0 001AT-42990755-2024": `N\u00b0 ${documento.numeroDocumento}`,
      "ANDERSON CARMELO WONG SAAVEDRA": fullName(documento.estudiante).toUpperCase(),
      "\u201cSANTO TOMAS\u201d": `\u201c${nombreCetpro}\u201d`,
      "AUXILIAR T\u00c9CNICO EN MEC\u00c1NICA DE MOTOS Y VEH\u00cdCULOS AFINES": titleProgram(documento.tipo, documento.nombrePrograma),
      "42990755": documento.estudiante.dni,
      "N\u00b0 000363-AT-GREL": `N\u00b0 ${documento.codigoRegistroUgel ?? ""}`,
      "RGR N\u00b0 003652-2024-GRL-GGR-GREL-G": `RGR N\u00b0 ${documento.codigoResolucionRgr ?? ""}`
    },
    [
      {
        marker: "POR TANTO:",
        replacements: [
          { search: "octubre", replacement: monthName(fecha) },
          { search: "San Juan Bautista", replacement: documento.cetpro.distrito || documento.cetpro.provincia },
          { search: "2024", replacement: String(fecha.getUTCFullYear()) },
          { search: "30", replacement: String(fecha.getUTCDate()).padStart(2, "0") }
        ]
      }
    ]
  );
  const outputWithInstitutionalCode = replaceDocxDrawingText(
    baseOutput,
    "Cuadro de texto 19",
    `N\u00b0 ${documento.numeroDocumento}`
  );
  const outputWithUgelCode = replaceDocxDrawingText(
    outputWithInstitutionalCode,
    "Cuadro de texto 39",
    `N\u00b0 ${documento.codigoRegistroUgel ?? ""}`
  );
  const outputWithRgrCode = replaceDocxDrawingText(
    outputWithUgelCode,
    "Cuadro de texto 1",
    `RGR N\u00b0 ${documento.codigoResolucionRgr ?? ""}`
  );
  const [cetproLogo, studentPhoto] = await Promise.all([
    readCetproLogo(documento.cetpro.logoUrl),
    readStudentPhoto(documento.estudiante.fotoUrl)
  ]);
  const outputWithFrontLogo = replaceDocxDrawingWithImage(
    outputWithRgrCode,
    "Imagen 10",
    cetproLogo
  );
  const outputWithLogos = replaceDocxDrawingWithImage(
    outputWithFrontLogo,
    "Imagen 16",
    cetproLogo
  );
  const output = replaceDocxDrawingWithImage(
    outputWithLogos,
    "Rectángulo 3",
    studentPhoto
  );

  const fileName = `${safeFileName(documento.numeroDocumento)}.docx`;
  return new NextResponse(new Uint8Array(output), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store, max-age=0"
    }
  });
}
