import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { NextResponse } from "next/server";
import PizZip from "pizzip";

import { audit } from "@/lib/audit";
import { renderCertificadoModularDocx, safeDocxFileName } from "@/lib/certificado-modular-docx";
import {
  CERTIFICADO_CICLO_GENERATED_ACTION,
  CICLO_ZIP_GENERATED_ACTION,
  CICLO_ZIP_STARTED_ACTION
} from "@/lib/certificados-modulares";
import { documentYear, formatDocumentoModular, moduloCodeFromNumber, nextCorrelativoFromNumeros } from "@/lib/documentos";
import { fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type Params = {
  params: Promise<{ id: string }>;
};

function publicStudentUrl(token: string) {
  const base = process.env.APP_PUBLIC_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/verificar/${token}`;
}

async function nextCertificadoCorrelativo(cetproId: string, fechaEmision: Date) {
  const year = documentYear(fechaEmision);
  const start = new Date(`${year}-01-01T00:00:00.000Z`);
  const end = new Date(`${year + 1}-01-01T00:00:00.000Z`);
  const documentos = await prisma.documentoAcademico.findMany({
    where: {
      cetproId,
      tipo: TipoDocumento.CERTIFICADO,
      fechaEmision: {
        gte: start,
        lt: end
      }
    },
    select: { numeroDocumento: true }
  });

  return nextCorrelativoFromNumeros(documentos.map((documento) => documento.numeroDocumento));
}

export async function GET(_request: Request, { params }: Params) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const { id } = await params;
  const fechaEmision = new Date();

  const grupo = await prisma.cicloProgramaGrupo.findFirst({
    where: {
      id,
      cicloProgramaEstudio: {
        estado: true,
        cicloAcademico: {
          cetproId: user.cetproId,
          estado: true
        }
      }
    },
    include: {
      cicloProgramaEstudio: {
        include: {
          cicloAcademico: true,
          planEstudio: true
        }
      },
      matriculas: {
        where: {
          estado: true,
          estudiante: {
            estado: true
          }
        },
        include: {
          estudiante: true
        },
        orderBy: [{ estudiante: { apellidos: "asc" } }, { estudiante: { nombres: "asc" } }]
      }
    }
  });
  if (!grupo) notFound();

  const ciclo = grupo.cicloProgramaEstudio.cicloAcademico;
  if (ciclo.fechaFin > fechaEmision) {
    redirect("/director/certificados-modulares?error=ciclo-activo");
  }
  const auditoriasCarpeta = await prisma.auditoria.findMany({
    where: {
      usuario: { cetproId: user.cetproId },
      OR: [
        {
          accion: { in: [CICLO_ZIP_GENERATED_ACTION, CICLO_ZIP_STARTED_ACTION] },
          tablaAfectada: "CicloAcademico",
          registroId: ciclo.id
        },
        {
          accion: CERTIFICADO_CICLO_GENERATED_ACTION,
          tablaAfectada: "DocumentoAcademico",
          detalle: { contains: `"cicloId":"${ciclo.id}"` }
        }
      ]
    },
    select: { accion: true }
  });
  const carpetaCicloGenerada =
    auditoriasCarpeta.some((item) => item.accion === CICLO_ZIP_GENERATED_ACTION) ||
    (
      auditoriasCarpeta.some((item) => item.accion === CERTIFICADO_CICLO_GENERATED_ACTION) &&
      !auditoriasCarpeta.some((item) => item.accion === CICLO_ZIP_STARTED_ACTION)
    );

  const modulo = await prisma.planEstudioModulo.findUnique({
    where: {
      codigoProgramaCnof_numeroModulo: {
        codigoProgramaCnof: grupo.cicloProgramaEstudio.codigoProgramaCnof,
        numeroModulo: grupo.numeroModulo
      }
    },
    include: {
      unidades: {
        where: { estado: true },
        select: { id: true }
      }
    }
  });
  if (!modulo || !modulo.unidades.length) {
    redirect("/director/certificados-modulares?error=modulo-sin-unidades");
  }

  const unidadIds = modulo.unidades.map((unidad) => unidad.id);
  const estudianteIds = grupo.matriculas.map((matricula) => matricula.estudiante.id);
  const calificaciones = estudianteIds.length
    ? await prisma.calificacionModulo.findMany({
        where: {
          estudianteId: { in: estudianteIds },
          cicloProgramaGrupoId: grupo.id,
          planEstudioModuloUnidadId: { in: unidadIds },
          calificacion: { not: null }
        },
        select: {
          estudianteId: true,
          planEstudioModuloUnidadId: true
        }
      })
    : [];
  const unidadesByEstudiante = new Map<string, Set<string>>();
  for (const calificacion of calificaciones) {
    const current = unidadesByEstudiante.get(calificacion.estudianteId) ?? new Set<string>();
    current.add(calificacion.planEstudioModuloUnidadId);
    unidadesByEstudiante.set(calificacion.estudianteId, current);
  }

  const matriculasCompletas = grupo.matriculas.filter((matricula) => {
    const unidadesCalificadas = unidadesByEstudiante.get(matricula.estudiante.id);
    return Boolean(unidadesCalificadas && unidadIds.every((unidadId) => unidadesCalificadas.has(unidadId)));
  });
  if (!matriculasCompletas.length) {
    redirect("/director/certificados-modulares?error=sin-estudiantes-listos");
  }

  const documentosExistentes = await prisma.documentoAcademico.findMany({
    where: {
      estudianteId: { in: matriculasCompletas.map((matricula) => matricula.estudiante.id) },
      cetproId: user.cetproId,
      tipo: TipoDocumento.CERTIFICADO,
      planEstudioModuloId: modulo.id,
      estado: { not: EstadoDocumento.ANULADO }
    },
    select: {
      id: true,
      estudianteId: true
    }
  });
  const documentoByEstudiante = new Map(documentosExistentes.map((documento) => [documento.estudianteId, documento]));
  const periodo =
    await prisma.periodoAcademico.findFirst({
      where: {
        nombre: ciclo.nombre,
        fechaInicio: ciclo.fechaInicio,
        fechaFin: ciclo.fechaFin
      },
      select: { id: true }
    }) ??
    await prisma.periodoAcademico.create({
      data: {
        nombre: ciclo.nombre,
        fechaInicio: ciclo.fechaInicio,
        fechaFin: ciclo.fechaFin,
        diasRegistroCertificaciones: 1,
        estado: true
      },
      select: { id: true }
    });

  for (const matricula of carpetaCicloGenerada ? [] : matriculasCompletas) {
    if (documentoByEstudiante.has(matricula.estudiante.id)) continue;

    const moduloCodigo = moduloCodeFromNumber(grupo.numeroModulo);
    const numeroDocumento = formatDocumentoModular({
      correlativo: await nextCertificadoCorrelativo(user.cetproId, fechaEmision),
      codigoPrograma: grupo.cicloProgramaEstudio.codigoProgramaCnof,
      modulo: moduloCodigo,
      dni: matricula.estudiante.dni,
      fechaEmision
    });
    const record = await prisma.documentoAcademico.create({
      data: {
        estudianteId: matricula.estudiante.id,
        cetproId: user.cetproId,
        periodoAcademicoId: periodo.id,
        tipo: TipoDocumento.CERTIFICADO,
        numeroDocumento,
        nombrePrograma: grupo.cicloProgramaEstudio.planEstudio.nombrePrograma,
        planEstudioModuloId: modulo.id,
        modulo: moduloCodigo,
        nombreModulo: modulo.nombreModulo,
        fechaEmision,
        qrUrl: publicStudentUrl(matricula.estudiante.publicToken),
        estado: EstadoDocumento.VALIDADO,
        observacion: `Generado desde carpeta masiva del ciclo ${ciclo.nombre}.`
      }
    });
    documentoByEstudiante.set(matricula.estudiante.id, { id: record.id, estudianteId: record.estudianteId });
    await audit(user, {
      accion: "GENERAR_CERTIFICADO_MODULAR_MASIVO",
      tablaAfectada: "DocumentoAcademico",
      registroId: record.id,
      detalle: { numeroDocumento, estudianteId: matricula.estudiante.id, grupoId: grupo.id, modulo: moduloCodigo }
    });
  }

  const zip = new PizZip();
  const moduloCodigo = moduloCodeFromNumber(grupo.numeroModulo);
  const folderName =
    safeDocxFileName(`${ciclo.nombre}_${grupo.cicloProgramaEstudio.codigoProgramaCnof}_${moduloCodigo}_${grupo.cicloProgramaEstudio.planEstudio.nombrePrograma}`) ||
    "certificados_modulares";

  let certificadosIncluidos = 0;
  for (const matricula of matriculasCompletas) {
    const documento = documentoByEstudiante.get(matricula.estudiante.id);
    if (!documento) continue;
    const rendered = await renderCertificadoModularDocx(documento.id, user.cetproId, { grupoId: grupo.id });
    const fileName = `${safeDocxFileName(fullName(matricula.estudiante))}_${rendered.fileName}`;
    zip.file(`${folderName}/${fileName}`, rendered.buffer);
    certificadosIncluidos += 1;
  }

  if (!certificadosIncluidos) {
    redirect("/director/certificados-modulares?error=sin-estudiantes-listos");
  }

  const buffer = zip.generate({ type: "nodebuffer", compression: "DEFLATE" });
  revalidatePath("/director/certificados-modulares");
  revalidatePath("/director/documentos");

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${folderName}.zip"`,
      "Cache-Control": "no-store, max-age=0"
    }
  });
}
