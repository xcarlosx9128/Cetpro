import { promises as fs } from "fs";
import { notFound } from "next/navigation";
import path from "path";

import { applyModernCertificateStyle } from "@/lib/certificado-modular-style";
import { readCetproLogo, readStudentPhoto } from "@/lib/docx-photo";
import {
  renderDocxTemplate,
  replaceDocxDrawingText,
  replaceDocxDrawingWithImage
} from "@/lib/docx-template";
import { fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export type CertificadoModularVersion = "clasica" | "moderna";

function slashDate(value: Date) {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(value);
}

function longDate(value: Date) {
  return new Intl.DateTimeFormat("es-PE", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(value);
}

export function safeDocxFileName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9.-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function textValue(value: string | null | undefined) {
  return value ?? "";
}

function institutionalCodeDisplay(numeroDocumento: string) {
  const parts = numeroDocumento.split("-");
  if (parts.length < 7) return `N° ${numeroDocumento}`;
  const correlativo = parts[0];
  const codigoPrograma = parts.slice(1, 4).join("-");
  const modulo = parts[4];
  const dni = parts[5];
  const year = parts[6];
  return `N° ${correlativo}- ${codigoPrograma}-${modulo}- ${dni}-${year}`;
}

export async function renderCertificadoModularDocx(
  documentoId: string,
  cetproId: string,
  options: { grupoId?: string; version?: CertificadoModularVersion } = {}
) {
  const documento = await prisma.documentoAcademico.findFirst({
    where: {
      id: documentoId,
      cetproId
    },
    include: {
      cetpro: true,
      estudiante: {
        include: {
          planEstudio: {
            include: {
              nivelFormacion: true
            }
          },
          matriculas: {
            include: {
              cicloProgramaGrupo: {
                include: {
                  cicloProgramaEstudio: {
                    include: {
                      cicloAcademico: true
                    }
                  }
                }
              }
            }
          }
        }
      },
      planEstudioModulo: {
        include: {
          unidades: {
            where: { estado: true },
            orderBy: { orden: "asc" }
          }
        }
      }
    }
  });
  if (!documento || !documento.planEstudioModulo) notFound();

  const grupo = documento.estudiante.matriculas.find((matricula) => {
    const grupoMatricula = matricula.cicloProgramaGrupo;
    if (options.grupoId) return grupoMatricula.id === options.grupoId;
    return (
      grupoMatricula.numeroModulo === documento.planEstudioModulo?.numeroModulo &&
      grupoMatricula.cicloProgramaEstudio.codigoProgramaCnof === documento.planEstudioModulo?.codigoProgramaCnof
    );
  })?.cicloProgramaGrupo;
  if (!grupo) notFound();
  const unidades = documento.planEstudioModulo.unidades;
  const calificaciones = await prisma.calificacionModulo.findMany({
    where: {
      estudianteId: documento.estudianteId,
      cicloProgramaGrupoId: grupo.id,
      planEstudioModuloUnidadId: { in: unidades.map((unidad) => unidad.id) }
    },
    select: {
      planEstudioModuloUnidadId: true,
      calificacion: true
    }
  });
  const notaByUnidad = new Map(calificaciones.map((item) => [item.planEstudioModuloUnidadId, item.calificacion]));
  const notas = unidades.map((unidad) => String(notaByUnidad.get(unidad.id) ?? ""));
  const totalHoras = unidades.reduce((sum, unidad) => sum + unidad.horas, 0);
  const ciclo = grupo.cicloProgramaEstudio.cicloAcademico;
  const nombreCetpro = documento.cetpro.nombre.replace(/^CETPRO\s+/i, "");
  const codigoRegistroParts = documento.numeroDocumento.split("-");
  const correlativoRegistro = codigoRegistroParts[0] ?? "";
  const codigoProgramaRegistro = codigoRegistroParts.slice(1, 4).join("-");
  const moduloRegistro = codigoRegistroParts[4] ?? documento.modulo ?? "M1";
  const dniRegistro = codigoRegistroParts[5] ?? documento.estudiante.dni;
  const templateName = moduloRegistro.toUpperCase() === "M2"
    ? "certificado-modular-panaderia-m2.docx"
    : "certificado-modular-panaderia-m1.docx";
  const templatePath = path.join(process.cwd(), "public", "templates", templateName);
  const template = await fs.readFile(templatePath);

  const output = renderDocxTemplate(
    template,
    {
      "N\u00b0 0003- C0610-1-001-M1- 71621663-2025": `N\u00b0 ${documento.numeroDocumento.replace(`-${documento.estudiante.dni}-`, `- ${documento.estudiante.dni}-`)}`,
      "0003": correlativoRegistro,
      "KAREN ANDREA BANDEIRA RAMIREZ": fullName(documento.estudiante).toUpperCase(),
      "71621663": dniRegistro,
      "C0610-1-001": codigoProgramaRegistro || documento.estudiante.codigoProgramaCnof,
      "-M1-": `-${moduloRegistro}-`,
      "\u201cSANTO TOMAS\u201d": `\u201c${nombreCetpro}\u201d`,
      "PANADER\u00cdA Y PASTELER\u00cdA": documento.nombrePrograma.toUpperCase(),
      "ELABORACI\u00d3N DE PRODUCTOS DE PANADER\u00cdA Y PASTELER\u00cdA APLICANDO BIOTECNOLOGIA": (documento.nombreModulo ?? "").toUpperCase(),
      "U.C.1. ACONDICIONAR LA MATERIA PRIMA E INSUMOS DE ACUERDO CON EL PLAN DE PRODUCCION ESPECIFICACIONES TECNICAS, PROCEDIMIENTOS DE LA EMPRESA Y NORMATIVA CORRESPONDIENTE.": textValue(unidades[0]?.unidadCompetencia),
      "U.D. N\u00b0 1: ORGANIZACI\u00d3N DEL AREA DE TRABAJO": textValue(unidades[0]?.unidadDidactica),
      "U.D. N\u00b0 2: BIOTECNOLOGIA EN PRODUCTOS DE PANADERIA": textValue(unidades[1]?.unidadDidactica),
      "U.D. N\u00b0 3: BIOTECNOLOGIA EN PRODUCTOS DE PASTELERIA": textValue(unidades[2]?.unidadDidactica),
      "U.D. N\u00b0 4: MEZCLADO EN PRODUCTOS DE PANADERIA": textValue(unidades[3]?.unidadDidactica),
      "U.D. N\u00b0 5: MEZCLADO EN PRODUCTOS DE PASTELERIA": textValue(unidades[4]?.unidadDidactica),
      "U.D. N\u00b0 6: COMUNICACI\u00d3N PARA EL DESARROLLO PERSONAL Y PROFESIONAL": textValue(unidades[5]?.unidadDidactica),
      "U.D. N\u00b0 7: APLICACIONES DE HERRAMIENTAS INFORM\u00c1TICAS": textValue(unidades[6]?.unidadDidactica),
      "ORGANIZAR EL AREA DE TARBAJO DE ACUERDO CON LAS ESPIFICACIONES TECNICAS Y NORMATIVA VIGENTE.": textValue(unidades[0]?.capacidades),
      "ELABORAR PRODUCTOS DE PANADERIA DE ACUERDO CON PROCEDIMIENTOS DE BIOTECNOLOGIA, PLAN DE PRODUCCION Y PROCEDIMIENTOS ESTABLECIDOS.": textValue(unidades[1]?.capacidades),
      "ELABORAR PRODUCTOS DE PASTELERIA DE ACUERDO CON PROCEDIMIENTOS DE BIOTECNOLOGIA, PLAN DE PRODUCCION Y PROCEDIMIENTOS ESTABLECIDOS.": textValue(unidades[2]?.capacidades),
      "ELABORAR PRODUCTOS DE PANADERIA DE ACUERDO CON PROCEDIMIENTOS DE MEZCLADO Y PLAN DE PRODUCCION.": textValue(unidades[3]?.capacidades),
      "ELABORAR PRODUCTOS DE PASTELERIA DE ACUERDO CON PROCEDIMIENTOS DE MEZCLADO Y PLAN DE PRODUCCION.": textValue(unidades[4]?.capacidades),
      "COMUNICAR CONCEPTOS, IDEAS, OPINIONES, SENTIMIENTOS Y HECHOS, EN FORMA ORAL, EN SITUACIONES RELACIONADAS EN SU ENTORNO PERSONAL Y PROFESIONAL. COMUNICAR CONCEPTOS, IDEAS, OPINIONES, SENTIMIENTOS Y HECHOS, EN FORMA ESCRITA, EN SITUACIONES RELACIONADAS A SU ENTORNO SOCIAL, EDUCATIVO Y LABORAL.": textValue(unidades[5]?.capacidades),
      "UTILIZAR APLICACACIONES Y HERRAMIENTAS DE LAS TIC DE MANERA RESPONSABLE Y TECNICA.UTILIZA SOFWARE EN LA REALIZACION DE TAREAS Y REQUERIMIENTOS VINCULADOS A SU PROGRAMA DE ESTUDIOS.": textValue(unidades[6]?.capacidades),
      "24/07/2025": slashDate(ciclo.fechaFin),
      "17/03/2025": slashDate(ciclo.fechaInicio),
      "10 de noviembre de 2025": longDate(documento.fechaEmision),
      "AUXILIAR T\u00c9CNICO": documento.estudiante.planEstudio.nivelFormacion.nombre.toUpperCase(),
      "496": String(totalHoras)
    },
    [
      {
        marker: "Calificaci\u00f3n",
        replacements: [
          { search: "16", replacement: notas[0] ?? "" },
          { search: "16", replacement: notas[1] ?? "" },
          { search: "16", replacement: notas[2] ?? "" },
          { search: "16", replacement: notas[3] ?? "" },
          { search: "16", replacement: notas[4] ?? "" },
          { search: "15", replacement: notas[5] ?? "" },
          { search: "15", replacement: notas[6] ?? "" },
          { search: "16", replacement: notas[7] ?? "" }
        ]
      }
    ]
  );
  const outputWithInstitutionalCode = replaceDocxDrawingText(
    output,
    "Cuadro de texto 19",
    institutionalCodeDisplay(documento.numeroDocumento)
  );
  const version = options.version ?? "clasica";
  const styledOutput = version === "moderna"
    ? applyModernCertificateStyle(outputWithInstitutionalCode, {
        estudiante: fullName(documento.estudiante),
        numeroDocumento: documento.numeroDocumento,
        nombrePrograma: documento.nombrePrograma,
        nombreModulo: documento.nombreModulo ?? ""
      })
    : outputWithInstitutionalCode;
  const [cetproLogo, studentPhoto] = await Promise.all([
    readCetproLogo(documento.cetpro.logoUrl),
    readStudentPhoto(documento.estudiante.fotoUrl)
  ]);
  const outputWithLogo = replaceDocxDrawingWithImage(
    styledOutput,
    "Imagen 22",
    cetproLogo
  );
  const outputWithPhoto = replaceDocxDrawingWithImage(
    outputWithLogo,
    "Rectángulo 20",
    studentPhoto
  );

  return {
    documento,
    buffer: outputWithPhoto,
    fileName: `${safeDocxFileName(documento.numeroDocumento)}${version === "moderna" ? "_moderno" : ""}.docx`
  };
}
