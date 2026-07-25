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
      fechaEmision: { gte: start, lt: end }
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

  const ciclo = await prisma.cicloAcademico.findFirst({
    where: {
      id,
      cetproId: user.cetproId,
      estado: true
    },
    include: {
      programas: {
        where: { estado: true },
        orderBy: { codigoProgramaCnof: "asc" },
        include: {
          planEstudio: {
            include: {
              modulos: {
                where: { estado: true },
                orderBy: { numeroModulo: "asc" },
                include: {
                  unidades: {
                    where: { estado: true },
                    orderBy: { orden: "asc" },
                    select: { id: true }
                  }
                }
              }
            }
          },
          grupos: {
            orderBy: [{ numeroModulo: "asc" }, { numeroGrupo: "asc" }],
            include: {
              matriculas: {
                where: {
                  estado: true,
                  estudiante: { estado: true }
                },
                include: { estudiante: true },
                orderBy: [{ estudiante: { apellidos: "asc" } }, { estudiante: { nombres: "asc" } }]
              }
            }
          }
        }
      }
    }
  });
  if (!ciclo) notFound();
  const cicloAcademico = ciclo;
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
  const marcadorCarpeta = auditoriasCarpeta.some((item) => item.accion === CICLO_ZIP_GENERATED_ACTION);
  const generacionIniciada = auditoriasCarpeta.some((item) => item.accion === CICLO_ZIP_STARTED_ACTION);
  const generacionAnterior = auditoriasCarpeta.some((item) => item.accion === CERTIFICADO_CICLO_GENERATED_ACTION);
  const carpetaCicloGenerada = marcadorCarpeta || (generacionAnterior && !generacionIniciada);

  if (!carpetaCicloGenerada && !generacionIniciada) {
    await audit(user, {
      accion: CICLO_ZIP_STARTED_ACTION,
      tablaAfectada: "CicloAcademico",
      registroId: ciclo.id,
      detalle: { fechaInicio: fechaEmision.toISOString() }
    });
  }

  let periodoId: string | null = null;
  async function getPeriodoId() {
    if (periodoId) return periodoId;

    const periodo =
      (await prisma.periodoAcademico.findFirst({
        where: {
          nombre: cicloAcademico.nombre,
          fechaInicio: cicloAcademico.fechaInicio,
          fechaFin: cicloAcademico.fechaFin
        },
        select: { id: true }
      })) ??
      (await prisma.periodoAcademico.create({
        data: {
          nombre: cicloAcademico.nombre,
          fechaInicio: cicloAcademico.fechaInicio,
          fechaFin: cicloAcademico.fechaFin,
          diasRegistroCertificaciones: 1,
          estado: true
        },
        select: { id: true }
      }));

    periodoId = periodo.id;
    return periodo.id;
  }

  const zip = new PizZip();
  let certificadosIncluidos = 0;
  let certificadosCreados = 0;

  for (const programa of ciclo.programas) {
    const carpetaPrograma =
      safeDocxFileName(`${programa.codigoProgramaCnof}_${programa.planEstudio.nombrePrograma}`) || "programa_de_estudios";

    for (const grupo of programa.grupos) {
      const modulo = programa.planEstudio.modulos.find((item) => item.numeroModulo === grupo.numeroModulo);
      if (!modulo || !modulo.unidades.length || !grupo.matriculas.length) continue;

      const unidadIds = modulo.unidades.map((unidad) => unidad.id);
      const estudianteIds = grupo.matriculas.map((matricula) => matricula.estudiante.id);
      const calificaciones = await prisma.calificacionModulo.findMany({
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
      });
      const unidadesByEstudiante = new Map<string, Set<string>>();
      for (const calificacion of calificaciones) {
        const unidadesCalificadas = unidadesByEstudiante.get(calificacion.estudianteId) ?? new Set<string>();
        unidadesCalificadas.add(calificacion.planEstudioModuloUnidadId);
        unidadesByEstudiante.set(calificacion.estudianteId, unidadesCalificadas);
      }

      const matriculasCompletas = grupo.matriculas.filter((matricula) => {
        const unidadesCalificadas = unidadesByEstudiante.get(matricula.estudiante.id);
        return Boolean(unidadesCalificadas && unidadIds.every((unidadId) => unidadesCalificadas.has(unidadId)));
      });
      if (!matriculasCompletas.length) continue;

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
      const moduloCodigo = moduloCodeFromNumber(grupo.numeroModulo);

      for (const matricula of carpetaCicloGenerada ? [] : matriculasCompletas) {
        if (documentoByEstudiante.has(matricula.estudiante.id)) continue;

        const numeroDocumento = formatDocumentoModular({
          correlativo: await nextCertificadoCorrelativo(user.cetproId, fechaEmision),
          codigoPrograma: programa.codigoProgramaCnof,
          modulo: moduloCodigo,
          dni: matricula.estudiante.dni,
          fechaEmision
        });
        const record = await prisma.documentoAcademico.create({
          data: {
            estudianteId: matricula.estudiante.id,
            cetproId: user.cetproId,
            periodoAcademicoId: await getPeriodoId(),
            tipo: TipoDocumento.CERTIFICADO,
            numeroDocumento,
            nombrePrograma: programa.planEstudio.nombrePrograma,
            planEstudioModuloId: modulo.id,
            modulo: moduloCodigo,
            nombreModulo: modulo.nombreModulo,
            fechaEmision,
            qrUrl: publicStudentUrl(matricula.estudiante.publicToken),
            estado: EstadoDocumento.VALIDADO,
            observacion: `Generado desde descarga masiva del ciclo ${ciclo.nombre}.`
          }
        });
        documentoByEstudiante.set(matricula.estudiante.id, { id: record.id, estudianteId: record.estudianteId });
        certificadosCreados += 1;
        await audit(user, {
          accion: CERTIFICADO_CICLO_GENERATED_ACTION,
          tablaAfectada: "DocumentoAcademico",
          registroId: record.id,
          detalle: {
            numeroDocumento,
            estudianteId: matricula.estudiante.id,
            cicloId: ciclo.id,
            grupoId: grupo.id,
            modulo: moduloCodigo
          }
        });
      }

      const carpetaModulo = safeDocxFileName(`${moduloCodigo}_${modulo.nombreModulo}`) || moduloCodigo;
      for (const matricula of matriculasCompletas) {
        const documento = documentoByEstudiante.get(matricula.estudiante.id);
        if (!documento) continue;

        const rendered = await renderCertificadoModularDocx(documento.id, user.cetproId, { grupoId: grupo.id });
        const nombreEstudiante = safeDocxFileName(fullName(matricula.estudiante)) || matricula.estudiante.dni;
        zip.file(`${carpetaPrograma}/${carpetaModulo}/${nombreEstudiante}_${rendered.fileName}`, rendered.buffer);
        certificadosIncluidos += 1;
      }
    }
  }

  if (!certificadosIncluidos) {
    redirect("/director/certificados-modulares?error=sin-estudiantes-listos");
  }

  if (!marcadorCarpeta) {
    await audit(user, {
      accion: CICLO_ZIP_GENERATED_ACTION,
      tablaAfectada: "CicloAcademico",
      registroId: ciclo.id,
      detalle: { certificadosCreados, certificadosIncluidos }
    });
  }

  const nombreZip = safeDocxFileName(`certificados_modulares_${ciclo.nombre}`) || "certificados_modulares_ciclo";
  const buffer = zip.generate({ type: "nodebuffer", compression: "DEFLATE" });
  revalidatePath("/director/certificados-modulares");
  revalidatePath("/director/documentos");

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${nombreZip}.zip"`,
      "Cache-Control": "no-store, max-age=0"
    }
  });
}
