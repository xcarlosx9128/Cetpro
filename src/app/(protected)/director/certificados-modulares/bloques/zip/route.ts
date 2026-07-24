import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";
import { NextResponse } from "next/server";
import PizZip from "pizzip";

import { audit } from "@/lib/audit";
import { renderCertificadoModularDocx, safeDocxFileName } from "@/lib/certificado-modular-docx";
import { documentYear, formatDocumentoModular, moduloCodeFromNumber } from "@/lib/documentos";
import { fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type RequestedItem = {
  estudianteId: string;
  grupoId: string;
};

function publicStudentUrl(token: string) {
  const base = process.env.APP_PUBLIC_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/verificar/${token}`;
}

async function nextCertificadoCorrelativo(cetproId: string, fechaEmision: Date) {
  const year = documentYear(fechaEmision);
  const start = new Date(`${year}-01-01T00:00:00.000Z`);
  const end = new Date(`${year + 1}-01-01T00:00:00.000Z`);
  const count = await prisma.documentoAcademico.count({
    where: {
      cetproId,
      tipo: TipoDocumento.CERTIFICADO,
      fechaEmision: { gte: start, lt: end }
    }
  });
  return count + 1;
}

function parseItems(value: unknown): RequestedItem[] | null {
  if (!value || typeof value !== "object" || !("items" in value) || !Array.isArray(value.items)) return null;
  if (!value.items.length || value.items.length > 100) return null;

  const unique = new Map<string, RequestedItem>();
  for (const item of value.items) {
    if (!item || typeof item !== "object" || !("estudianteId" in item) || !("grupoId" in item)) return null;
    if (typeof item.estudianteId !== "string" || typeof item.grupoId !== "string") return null;
    if (!item.estudianteId.trim() || !item.grupoId.trim()) return null;
    unique.set(`${item.grupoId}:${item.estudianteId}`, {
      estudianteId: item.estudianteId,
      grupoId: item.grupoId
    });
  }
  return Array.from(unique.values());
}

export async function POST(request: Request) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();

  const body = await request.json().catch(() => null);
  const requestedItems = parseItems(body);
  const version = body && typeof body === "object" && "version" in body && body.version === "moderna"
    ? "moderna"
    : "clasica";
  if (!requestedItems) {
    return NextResponse.json({ error: "Selecciona entre 1 y 100 certificados validos." }, { status: 400 });
  }

  const fechaEmision = new Date();
  const estudianteIds = [...new Set(requestedItems.map((item) => item.estudianteId))];
  const grupos = await prisma.cicloProgramaGrupo.findMany({
    where: {
      id: { in: [...new Set(requestedItems.map((item) => item.grupoId))] },
      cicloProgramaEstudio: {
        cicloAcademico: { cetproId: user.cetproId }
      }
    },
    include: {
      cicloProgramaEstudio: {
        include: {
          cicloAcademico: true,
          planEstudio: {
            include: {
              modulos: {
                where: { estado: true },
                include: {
                  unidades: {
                    where: { estado: true },
                    select: { id: true }
                  }
                }
              }
            }
          }
        }
      },
      matriculas: {
        where: {
          estado: true,
          estudianteId: { in: estudianteIds },
          estudiante: { estado: true, cetproId: user.cetproId }
        },
        include: { estudiante: true }
      }
    }
  });
  const grupoById = new Map(grupos.map((grupo) => [grupo.id, grupo]));

  const entries = [];
  for (const requested of requestedItems) {
    const grupo = grupoById.get(requested.grupoId);
    const matricula = grupo?.matriculas.find((item) => item.estudianteId === requested.estudianteId);
    if (!grupo || !matricula) {
      return NextResponse.json({ error: "Uno de los estudiantes seleccionados ya no pertenece al grupo indicado." }, { status: 400 });
    }

    const ciclo = grupo.cicloProgramaEstudio.cicloAcademico;
    if (ciclo.fechaFin > fechaEmision) {
      return NextResponse.json({ error: `El ciclo ${ciclo.nombre} aun no ha finalizado.` }, { status: 400 });
    }

    const modulo = grupo.cicloProgramaEstudio.planEstudio.modulos.find(
      (item) => item.numeroModulo === grupo.numeroModulo
    );
    if (!modulo || !modulo.unidades.length) {
      return NextResponse.json({ error: `El modulo del estudiante ${fullName(matricula.estudiante)} no esta configurado.` }, { status: 400 });
    }

    entries.push({ requested, grupo, matricula, ciclo, modulo });
  }

  const calificaciones = await prisma.calificacionModulo.findMany({
    where: {
      OR: entries.map((entry) => ({
        estudianteId: entry.requested.estudianteId,
        cicloProgramaGrupoId: entry.requested.grupoId,
        planEstudioModuloUnidadId: { in: entry.modulo.unidades.map((unidad) => unidad.id) },
        calificacion: { not: null }
      }))
    },
    select: {
      estudianteId: true,
      cicloProgramaGrupoId: true,
      planEstudioModuloUnidadId: true
    }
  });
  const unidadesBySelection = new Map<string, Set<string>>();
  for (const calificacion of calificaciones) {
    const key = `${calificacion.cicloProgramaGrupoId}:${calificacion.estudianteId}`;
    const current = unidadesBySelection.get(key) ?? new Set<string>();
    current.add(calificacion.planEstudioModuloUnidadId);
    unidadesBySelection.set(key, current);
  }
  for (const entry of entries) {
    const key = `${entry.requested.grupoId}:${entry.requested.estudianteId}`;
    const unidadesCalificadas = unidadesBySelection.get(key);
    if (!unidadesCalificadas || entry.modulo.unidades.some((unidad) => !unidadesCalificadas.has(unidad.id))) {
      return NextResponse.json({ error: `${fullName(entry.matricula.estudiante)} tiene notas pendientes en el modulo seleccionado.` }, { status: 400 });
    }
  }

  const documentosExistentes = await prisma.documentoAcademico.findMany({
    where: {
      cetproId: user.cetproId,
      tipo: TipoDocumento.CERTIFICADO,
      estado: { not: EstadoDocumento.ANULADO },
      OR: entries.map((entry) => ({
        estudianteId: entry.requested.estudianteId,
        planEstudioModuloId: entry.modulo.id
      }))
    },
    select: { id: true, estudianteId: true, planEstudioModuloId: true }
  });
  const documentoBySelection = new Map(
    documentosExistentes.map((documento) => [
      `${documento.estudianteId}:${documento.planEstudioModuloId}`,
      documento
    ])
  );
  const periodoByCiclo = new Map<string, string>();
  let correlativo = await nextCertificadoCorrelativo(user.cetproId, fechaEmision);
  let certificadosCreados = 0;

  for (const entry of entries) {
    const documentKey = `${entry.requested.estudianteId}:${entry.modulo.id}`;
    if (documentoBySelection.has(documentKey)) continue;

    let periodoId = periodoByCiclo.get(entry.ciclo.id);
    if (!periodoId) {
      const periodo =
        (await prisma.periodoAcademico.findFirst({
          where: {
            nombre: entry.ciclo.nombre,
            fechaInicio: entry.ciclo.fechaInicio,
            fechaFin: entry.ciclo.fechaFin
          },
          select: { id: true }
        })) ??
        (await prisma.periodoAcademico.create({
          data: {
            nombre: entry.ciclo.nombre,
            fechaInicio: entry.ciclo.fechaInicio,
            fechaFin: entry.ciclo.fechaFin,
            diasRegistroCertificaciones: 1,
            estado: true
          },
          select: { id: true }
        }));
      periodoId = periodo.id;
      periodoByCiclo.set(entry.ciclo.id, periodoId);
    }

    const moduloCodigo = moduloCodeFromNumber(entry.grupo.numeroModulo);
    const numeroDocumento = formatDocumentoModular({
      correlativo,
      codigoPrograma: entry.grupo.cicloProgramaEstudio.codigoProgramaCnof,
      modulo: moduloCodigo,
      dni: entry.matricula.estudiante.dni,
      fechaEmision
    });
    correlativo += 1;

    const record = await prisma.documentoAcademico.create({
      data: {
        estudianteId: entry.requested.estudianteId,
        cetproId: user.cetproId,
        periodoAcademicoId: periodoId,
        tipo: TipoDocumento.CERTIFICADO,
        numeroDocumento,
        nombrePrograma: entry.grupo.cicloProgramaEstudio.planEstudio.nombrePrograma,
        planEstudioModuloId: entry.modulo.id,
        modulo: moduloCodigo,
        nombreModulo: entry.modulo.nombreModulo,
        fechaEmision,
        qrUrl: publicStudentUrl(entry.matricula.estudiante.publicToken),
        estado: EstadoDocumento.BORRADOR,
        observacion: `Generado desde bloque personalizado del ciclo ${entry.ciclo.nombre}.`
      },
      select: { id: true, estudianteId: true, planEstudioModuloId: true }
    });
    documentoBySelection.set(documentKey, record);
    certificadosCreados += 1;
    await audit(user, {
      accion: "GENERAR_CERTIFICADO_MODULAR_BLOQUE",
      tablaAfectada: "DocumentoAcademico",
      registroId: record.id,
      detalle: {
        numeroDocumento,
        estudianteId: entry.requested.estudianteId,
        cicloId: entry.ciclo.id,
        grupoId: entry.grupo.id,
        modulo: moduloCodigo
      }
    });
  }

  const zip = new PizZip();
  for (const entry of entries) {
    const documento = documentoBySelection.get(`${entry.requested.estudianteId}:${entry.modulo.id}`);
    if (!documento) continue;

    const rendered = await renderCertificadoModularDocx(documento.id, user.cetproId, {
      grupoId: entry.grupo.id,
      version
    });
    const cicloFolder = safeDocxFileName(entry.ciclo.nombre) || "ciclo_academico";
    const programaFolder = safeDocxFileName(
      `${entry.grupo.cicloProgramaEstudio.codigoProgramaCnof}_${entry.grupo.cicloProgramaEstudio.planEstudio.nombrePrograma}`
    ) || "programa_de_estudios";
    const moduloFolder = safeDocxFileName(
      `${moduloCodeFromNumber(entry.grupo.numeroModulo)}_${entry.modulo.nombreModulo}`
    ) || "modulo";
    const estudianteName = safeDocxFileName(fullName(entry.matricula.estudiante)) || entry.matricula.estudiante.dni;
    zip.file(`${cicloFolder}/${programaFolder}/${moduloFolder}/${estudianteName}_${rendered.fileName}`, rendered.buffer);
  }

  await audit(user, {
    accion: "DESCARGAR_BLOQUE_CERTIFICADOS_MODULARES",
    tablaAfectada: "DocumentoAcademico",
    registroId: user.cetproId,
    detalle: { seleccionados: entries.length, certificadosCreados, version }
  });

  const buffer = zip.generate({ type: "nodebuffer", compression: "DEFLATE" });
  const date = fechaEmision.toISOString().slice(0, 10);
  revalidatePath("/director/certificados-modulares");
  revalidatePath("/director/documentos");

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="certificados_modulares_${version}_${date}.zip"`,
      "Cache-Control": "no-store, max-age=0"
    }
  });
}
