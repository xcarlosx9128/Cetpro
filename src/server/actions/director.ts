"use server";

import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";
import bcrypt from "bcrypt";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import * as XLSX from "xlsx";
import { z } from "zod";

import { assertDirectorOwnsDocument, assertDirectorOwnsStudent } from "@/lib/access";
import { audit } from "@/lib/audit";
import { CERTIFICADO_DELETE_WINDOW_MS } from "@/lib/certificados-modulares";
import {
  correlativoFromNumeroDocumento,
  documentYear,
  formatDocumentoModular,
  formatTituloDocumento,
  isTituloDocumento,
  moduloCodeFromNumber,
  moduloNumberFromCode,
  nextCorrelativoFromNumeros
} from "@/lib/documentos";
import { isCertificationWindowActive } from "@/lib/periodos";
import { matriculaModuloError, type MatriculaModuloError } from "@/lib/matriculas";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { uploadStorageObject } from "@/lib/supabase-storage";
import {
  cetproSchema,
  documentoSchema,
  estudianteSchema,
  parseForm,
  parseId
} from "@/lib/validation";

function publicStudentUrl(token: string) {
  const base = process.env.APP_PUBLIC_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/verificar/${token}`;
}

function safeUploadPart(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/^_+|_+$/g, "") || "archivo";
}

async function saveStudentPhoto(formData: FormData, cetproId: string, dni: string) {
  const file = formData.get("foto");
  if (!(file instanceof File) || file.size === 0) return null;
  if (!file.type.startsWith("image/")) return null;

  const extByType: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp"
  };
  const fallbackExt = file.name.split(".").at(-1)?.toLowerCase() ?? "";
  const ext = extByType[file.type] ?? (["jpg", "jpeg", "png", "webp"].includes(fallbackExt) ? fallbackExt : "jpg");
  const fileName = `${safeUploadPart(dni)}-${Date.now()}.${ext}`;
  const objectPath = `${safeUploadPart(cetproId)}/${fileName}`;
  return uploadStorageObject(
    "photos",
    objectPath,
    Buffer.from(await file.arrayBuffer()),
    file.type || "application/octet-stream"
  );
}

async function requireDirector() {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  return user;
}

const profesorSchema = z.object({
  dni: z.string().trim().regex(/^\d{8}$/, "El DNI debe tener 8 digitos."),
  nombres: z.string().trim().min(1, "Nombres obligatorios."),
  apellidos: z.string().trim().min(1, "Apellidos obligatorios."),
  correo: z.string().trim().toLowerCase().email("Correo invalido."),
  celular: z.string().trim().optional().transform((value) => value || null),
  password: z.string().min(8, "La contrasena debe tener minimo 8 caracteres.")
});

const profesorUpdateSchema = profesorSchema.extend({
  password: z.string().trim().optional().transform((value) => value || null).refine(
    (value) => !value || value.length >= 8,
    "La contrasena debe tener minimo 8 caracteres."
  )
});

async function requireActiveCertificationPeriod(periodoAcademicoId: string) {
  const periodo = await prisma.periodoAcademico.findFirst({
    where: { id: periodoAcademicoId, estado: true },
    select: {
      id: true,
      fechaFin: true,
      diasRegistroCertificaciones: true
    }
  });

  if (!periodo || !isCertificationWindowActive(periodo)) {
    redirect("/director/documentos/nuevo?error=periodo-cerrado");
  }
}

async function nextDocumentoCorrelativo(cetproId: string, fechaEmision: Date, tipo?: TipoDocumento) {
  const year = documentYear(fechaEmision);
  const start = new Date(`${year}-01-01T00:00:00.000Z`);
  const end = new Date(`${year + 1}-01-01T00:00:00.000Z`);
  const tipoWhere = tipo
    ? isTituloDocumento(tipo)
      ? { tipo: { in: [TipoDocumento.TITULO_AUXILIAR_TECNICO, TipoDocumento.TITULO_TECNICO] } }
      : { tipo }
    : {};
  const documentos = await prisma.documentoAcademico.findMany({
    where: {
      cetproId,
      ...tipoWhere,
      fechaEmision: {
        gte: start,
        lt: end
      }
    },
    select: { numeroDocumento: true }
  });

  return nextCorrelativoFromNumeros(documentos.map((documento) => documento.numeroDocumento));
}

async function documentoPayload(user: Awaited<ReturnType<typeof requireDirector>>, formData: FormData, currentNumeroDocumento?: string) {
  const data = parseForm(documentoSchema, formData);
  await requireActiveCertificationPeriod(data.periodoAcademicoId);

  const estudiante = await prisma.estudiante.findFirst({
    where: { id: data.estudianteId, cetproId: user.cetproId! },
    select: {
      id: true,
      dni: true,
      publicToken: true,
      cicloProgramaGrupo: {
        select: {
          numeroModulo: true
        }
      },
      planEstudio: {
        select: {
          codigoProgramaCnof: true,
          nivelFormacionId: true,
          nombrePrograma: true
        }
      }
    }
  });
  if (!estudiante) notFound();

  const numeroModulo = estudiante.cicloProgramaGrupo?.numeroModulo ?? moduloNumberFromCode(data.modulo);
  const modulo = moduloCodeFromNumber(numeroModulo);
  const planModulo = await prisma.planEstudioModulo.findUnique({
    where: {
      codigoProgramaCnof_numeroModulo: {
        codigoProgramaCnof: estudiante.planEstudio.codigoProgramaCnof,
        numeroModulo
      }
    },
    select: {
      id: true,
      nombreModulo: true
    }
  });
  const correlativo =
    currentNumeroDocumento
      ? (correlativoFromNumeroDocumento(currentNumeroDocumento) ?? await nextDocumentoCorrelativo(user.cetproId!, data.fechaEmision, data.tipo))
      : await nextDocumentoCorrelativo(user.cetproId!, data.fechaEmision, data.tipo);

  return {
    data,
    estudiante,
    numeroDocumento: isTituloDocumento(data.tipo)
      ? formatTituloDocumento({
          correlativo,
          tipo: data.tipo,
          dni: estudiante.dni,
          fechaEmision: data.fechaEmision
        })
      : formatDocumentoModular({
          correlativo,
          codigoPrograma: estudiante.planEstudio.codigoProgramaCnof,
          modulo,
          dni: estudiante.dni,
          fechaEmision: data.fechaEmision
        }),
    modulo: isTituloDocumento(data.tipo) ? null : modulo,
    planEstudioModuloId: isTituloDocumento(data.tipo) ? null : (planModulo?.id ?? null),
    nombreModulo: isTituloDocumento(data.tipo) ? null : (planModulo?.nombreModulo ?? null),
    nombrePrograma: estudiante.planEstudio.nombrePrograma
  };
}

async function requireDirectorOwnsCicloPrograma(user: Awaited<ReturnType<typeof requireDirector>>, cicloProgramaEstudioId: string) {
  const apertura = await prisma.cicloProgramaEstudio.findFirst({
    where: {
      id: cicloProgramaEstudioId,
      estado: true,
      cicloAcademico: {
        cetproId: user.cetproId!,
        estado: true
      }
    },
    select: {
      id: true,
      codigoProgramaCnof: true,
      cantidadGrupos: true,
      cicloAcademicoId: true,
      grupos: {
        select: {
          id: true,
          numeroGrupo: true,
          numeroModulo: true
        },
        orderBy: { numeroGrupo: "asc" }
      }
    }
  });

  if (!apertura) notFound();
  return apertura;
}

function assertGrupoDisponible(apertura: Awaited<ReturnType<typeof requireDirectorOwnsCicloPrograma>>, numeroGrupo: number) {
  const grupo = apertura.grupos.find((item) => item.numeroGrupo === numeroGrupo);
  if (!grupo) notFound();
  return grupo;
}

async function moduloCumplido(estudianteId: string, codigoProgramaCnof: string, numeroModulo: number) {
  const modulo = await prisma.planEstudioModulo.findUnique({
    where: {
      codigoProgramaCnof_numeroModulo: {
        codigoProgramaCnof,
        numeroModulo
      }
    },
    include: {
      unidades: {
        where: { estado: true },
        select: { id: true }
      }
    }
  });
  if (!modulo || !modulo.unidades.length) return false;

  const certificado = await prisma.documentoAcademico.findFirst({
    where: {
      estudianteId,
      tipo: TipoDocumento.CERTIFICADO,
      planEstudioModuloId: modulo.id,
      estado: { not: EstadoDocumento.ANULADO }
    },
    select: { id: true }
  });
  if (certificado) return true;

  const calificaciones = await prisma.calificacionModulo.findMany({
    where: {
      estudianteId,
      planEstudioModuloUnidadId: {
        in: modulo.unidades.map((unidad) => unidad.id)
      },
      calificacion: { not: null }
    },
    select: { planEstudioModuloUnidadId: true }
  });
  const unidadesCalificadas = new Set(calificaciones.map((calificacion) => calificacion.planEstudioModuloUnidadId));
  return modulo.unidades.every((unidad) => unidadesCalificadas.has(unidad.id));
}

function tituloRequirement(tipo: TipoDocumento) {
  if (tipo === TipoDocumento.TITULO_AUXILIAR_TECNICO) {
    return { nivelFormacionId: 1, modulos: 2 };
  }
  if (tipo === TipoDocumento.TITULO_TECNICO) {
    return { nivelFormacionId: 2, modulos: 4 };
  }
  return null;
}

function tituloPorNivel(nivelFormacionId: number) {
  if (nivelFormacionId === 1) return TipoDocumento.TITULO_AUXILIAR_TECNICO;
  if (nivelFormacionId === 2) return TipoDocumento.TITULO_TECNICO;
  return null;
}

async function tituloError(
  estudiante: { id: string; planEstudio: { codigoProgramaCnof: string; nivelFormacionId: number } },
  tipo: TipoDocumento
) {
  const requirement = tituloRequirement(tipo);
  if (!requirement) return null;

  if (estudiante.planEstudio.nivelFormacionId !== requirement.nivelFormacionId) {
    return "tipo-titulo-invalido";
  }

  for (let numeroModulo = 1; numeroModulo <= requirement.modulos; numeroModulo += 1) {
    const cumplido = await moduloCumplido(estudiante.id, estudiante.planEstudio.codigoProgramaCnof, numeroModulo);
    if (!cumplido) return "titulo-incompleto";
  }

  return null;
}

async function periodoAcademicoParaTitulo(estudianteId: string, fechaEmision: Date) {
  const matricula = await prisma.estudianteMatricula.findFirst({
    where: { estudianteId },
    include: {
      cicloProgramaEstudio: {
        include: {
          cicloAcademico: true
        }
      }
    },
    orderBy: { updatedAt: "desc" }
  });
  const ciclo = matricula?.cicloProgramaEstudio.cicloAcademico;

  if (ciclo) {
    const periodo = await prisma.periodoAcademico.findFirst({
      where: {
        nombre: ciclo.nombre,
        fechaInicio: ciclo.fechaInicio,
        fechaFin: ciclo.fechaFin
      },
      select: { id: true }
    });
    if (periodo) return periodo;
    return prisma.periodoAcademico.create({
      data: {
        nombre: ciclo.nombre,
        fechaInicio: ciclo.fechaInicio,
        fechaFin: ciclo.fechaFin,
        diasRegistroCertificaciones: 1,
        estado: true
      },
      select: { id: true }
    });
  }

  const year = documentYear(fechaEmision);
  const fechaInicio = new Date(`${year}-01-01T00:00:00.000Z`);
  const fechaFin = new Date(`${year}-12-31T00:00:00.000Z`);
  const nombre = `Titulos ${year}`;
  const periodo = await prisma.periodoAcademico.findFirst({
    where: { nombre, fechaInicio, fechaFin },
    select: { id: true }
  });
  if (periodo) return periodo;
  return prisma.periodoAcademico.create({
    data: {
      nombre,
      fechaInicio,
      fechaFin,
      diasRegistroCertificaciones: 1,
      estado: true
    },
    select: { id: true }
  });
}

function redirectMatriculaModulo(returnTo: string, error: MatriculaModuloError) {
  redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}error=${error}`);
}

async function upsertMatriculaEstudiante(estudianteId: string, apertura: Awaited<ReturnType<typeof requireDirectorOwnsCicloPrograma>>, grupo: ReturnType<typeof assertGrupoDisponible>) {
  return prisma.estudianteMatricula.upsert({
    where: {
      estudianteId_cicloProgramaGrupoId: {
        estudianteId,
        cicloProgramaGrupoId: grupo.id
      }
    },
    update: {
      cicloProgramaEstudioId: apertura.id,
      numeroGrupo: grupo.numeroGrupo,
      estado: true
    },
    create: {
      estudianteId,
      cicloProgramaEstudioId: apertura.id,
      cicloProgramaGrupoId: grupo.id,
      numeroGrupo: grupo.numeroGrupo,
      estado: true
    }
  });
}

function safeReturnPath(formData: FormData, fallback: string) {
  const value = String(formData.get("returnTo") ?? "");
  return value.startsWith("/director/") ? value : fallback;
}

function requiredId(value: string) {
  return z.string().trim().min(1).parse(value);
}

const MAX_STUDENT_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_CETPRO_LOGO_BYTES = 5 * 1024 * 1024;

function strictStudentPhotoExtension(bytes: Buffer, mimeType: string) {
  const isJpeg =
    bytes.length >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;
  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const isPng =
    bytes.length >= pngSignature.length &&
    pngSignature.every((value, index) => bytes[index] === value);

  if (mimeType === "image/jpeg" && isJpeg) return "jpg";
  if (mimeType === "image/png" && isPng) return "png";
  return null;
}

async function saveCetproLogo(formData: FormData, cetproId: string) {
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return null;
  if (file.size > MAX_CETPRO_LOGO_BYTES) {
    redirect("/director/cetpro?error=logo-muy-grande");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = strictStudentPhotoExtension(bytes, file.type);
  if (!extension) {
    redirect("/director/cetpro?error=logo-invalido");
  }

  const cetproFolder = safeUploadPart(cetproId);
  const fileName = `logo-${Date.now()}.${extension}`;
  return uploadStorageObject(
    "logos",
    `${cetproFolder}/${fileName}`,
    bytes,
    extension === "png" ? "image/png" : "image/jpeg"
  );
}

function safePhotoReturnPath(formData: FormData, fallback: string) {
  const candidate = String(formData.get("returnTo") ?? "");
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return fallback;

  try {
    const url = new URL(candidate, "http://cetpro.local");
    if (url.origin !== "http://cetpro.local" || !url.pathname.startsWith("/director/")) return fallback;
    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
}

function photoFeedbackPath(returnTo: string, type: "error" | "ok", value: string) {
  const url = new URL(returnTo, "http://cetpro.local");
  url.searchParams.delete("error");
  url.searchParams.delete("ok");
  url.searchParams.set(type, value);
  return `${url.pathname}${url.search}`;
}

export async function updateStudentPhoto(formData: FormData) {
  const user = await requireDirector();
  const estudianteId = requiredId(String(formData.get("id") ?? ""));
  const returnTo = safePhotoReturnPath(formData, "/director/documentos");
  const estudiante = await prisma.estudiante.findFirst({
    where: {
      id: estudianteId,
      cetproId: user.cetproId!
    },
    select: {
      id: true,
      dni: true,
      publicToken: true,
      fotoUrl: true
    }
  });
  if (!estudiante) notFound();

  const file = formData.get("foto");
  if (!(file instanceof File) || file.size === 0) {
    redirect(photoFeedbackPath(returnTo, "error", "foto-invalida"));
  }
  if (file.size > MAX_STUDENT_PHOTO_BYTES) {
    redirect(photoFeedbackPath(returnTo, "error", "foto-muy-grande"));
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = strictStudentPhotoExtension(bytes, file.type);
  if (!extension) {
    redirect(photoFeedbackPath(returnTo, "error", "foto-invalida"));
  }

  const cetproFolder = safeUploadPart(user.cetproId!);
  const fileName = `${safeUploadPart(estudiante.dni)}-${Date.now()}.${extension}`;
  const fotoUrl = await uploadStorageObject(
    "photos",
    `${cetproFolder}/${fileName}`,
    bytes,
    extension === "png" ? "image/png" : "image/jpeg"
  );

  await prisma.estudiante.update({
    where: { id: estudiante.id },
    data: { fotoUrl }
  });
  await audit(user, {
    accion: "ACTUALIZAR_FOTO",
    tablaAfectada: "Estudiante",
    registroId: estudiante.id,
    detalle: {
      dni: estudiante.dni,
      reemplazo: Boolean(estudiante.fotoUrl),
      tipoArchivo: file.type,
      bytes: file.size
    }
  });

  revalidatePath(`/director/estudiantes/${estudiante.id}`);
  revalidatePath("/director/documentos");
  revalidatePath("/director/certificados-modulares");
  revalidatePath(`/verificar/${estudiante.publicToken}`);
  redirect(photoFeedbackPath(returnTo, "ok", "foto-actualizada"));
}

export async function updateOwnCetpro(formData: FormData) {
  const user = await requireDirector();
  const parsed = parseForm(cetproSchema, formData);
  const logoUrl = await saveCetproLogo(formData, user.cetproId!);
  const currentCetpro = await prisma.cetpro.findUnique({
    where: { id: user.cetproId! },
    select: { logoUrl: true }
  });
  await prisma.cetpro.update({
    where: { id: user.cetproId! },
    data: {
      nombre: parsed.nombre,
      codigoModular: parsed.codigoModular,
      direccion: parsed.direccion,
      distrito: parsed.distrito,
      provincia: parsed.provincia,
      ...(logoUrl ? { logoUrl } : {})
    }
  });
  await audit(user, {
    accion: "EDITAR",
    tablaAfectada: "Cetpro",
    registroId: user.cetproId!,
    detalle: {
      ...parsed,
      logoActualizado: Boolean(logoUrl),
      logoReemplazado: Boolean(logoUrl && currentCetpro?.logoUrl)
    }
  });
  revalidatePath("/director/cetpro");
  redirect("/director/cetpro?ok=cetpro-guardado");
}

export async function createProfesor(formData: FormData) {
  const user = await requireDirector();
  const parsed = parseForm(profesorSchema, formData);
  const existing = await prisma.usuario.findUnique({ where: { dni: parsed.dni } });
  if (existing && (existing.rol !== Rol.DOCENTE || existing.cetproId !== user.cetproId)) notFound();

  const payload = {
    dni: parsed.dni,
    nombres: parsed.nombres,
    apellidos: parsed.apellidos,
    correo: parsed.correo,
    celular: parsed.celular,
    rol: Rol.DOCENTE,
    cetproId: user.cetproId!,
    ugelId: null,
    estado: true,
    passwordHash: await bcrypt.hash(parsed.password, 12)
  };

  const record = existing
    ? await prisma.usuario.update({
        where: { id: existing.id },
        data: payload
      })
    : await prisma.usuario.create({
        data: payload
      });

  await audit(user, {
    accion: existing ? "EDITAR" : "CREAR",
    tablaAfectada: "Usuario",
    registroId: record.id,
    detalle: { dni: parsed.dni, correo: parsed.correo, rol: Rol.DOCENTE }
  });
  revalidatePath("/director/profesores");
  revalidatePath("/director/ciclos");
  redirect(`/director/profesores?ok=${existing ? "profesor-guardado" : "profesor-creado"}`);
}

export async function updateProfesor(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  const parsed = parseForm(profesorUpdateSchema, formData);
  const current = await prisma.usuario.findFirst({
    where: { id, rol: Rol.DOCENTE, cetproId: user.cetproId! },
    select: { id: true }
  });
  if (!current) notFound();

  await prisma.usuario.update({
    where: { id },
    data: {
      dni: parsed.dni,
      nombres: parsed.nombres,
      apellidos: parsed.apellidos,
      correo: parsed.correo,
      celular: parsed.celular,
      ...(parsed.password ? { passwordHash: await bcrypt.hash(parsed.password, 12) } : {})
    }
  });

  await audit(user, {
    accion: "EDITAR",
    tablaAfectada: "Usuario",
    registroId: id,
    detalle: { dni: parsed.dni, correo: parsed.correo, rol: Rol.DOCENTE }
  });
  revalidatePath("/director/profesores");
  revalidatePath("/director/ciclos");
  redirect("/director/profesores?ok=profesor-guardado");
}

export async function toggleProfesor(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  const current = await prisma.usuario.findFirstOrThrow({
    where: { id, rol: Rol.DOCENTE, cetproId: user.cetproId! }
  });
  await prisma.usuario.update({ where: { id }, data: { estado: !current.estado } });
  await audit(user, {
    accion: current.estado ? "DESACTIVAR" : "ACTIVAR",
    tablaAfectada: "Usuario",
    registroId: id
  });
  revalidatePath("/director/profesores");
  revalidatePath("/director/ciclos");
  redirect("/director/profesores?ok=profesor-estado");
}

export async function createEstudiante(formData: FormData) {
  const user = await requireDirector();
  const data = parseForm(estudianteSchema, formData);
  const apertura = await requireDirectorOwnsCicloPrograma(user, data.cicloProgramaEstudioId);
  const grupo = assertGrupoDisponible(apertura, data.numeroGrupo);
  const existingStudent = await prisma.estudiante.findUnique({
    where: {
      cetproId_dni: {
        cetproId: user.cetproId!,
        dni: data.dni
      }
    },
    select: { id: true }
  });
  if (existingStudent) {
    const returnTo = safeReturnPath(formData, "/director/estudiantes/nuevo");
    const matriculaError = await matriculaModuloError(prisma, existingStudent.id, apertura.codigoProgramaCnof, grupo);
    if (matriculaError) redirectMatriculaModulo(returnTo, matriculaError);
  }
  const fotoUrl = await saveStudentPhoto(formData, user.cetproId!, data.dni);

  const record = await prisma.estudiante.upsert({
    where: {
      cetproId_dni: {
        cetproId: user.cetproId!,
        dni: data.dni
      }
    },
    update: {
      codigoProgramaCnof: apertura.codigoProgramaCnof,
      cicloProgramaEstudioId: apertura.id,
      cicloProgramaGrupoId: grupo.id,
      numeroGrupo: data.numeroGrupo,
      nombres: data.nombres,
      apellidos: data.apellidos,
      fechaNacimiento: data.fechaNacimiento,
      ...(fotoUrl ? { fotoUrl } : {}),
      estado: true
    },
    create: {
      cetproId: user.cetproId!,
      codigoProgramaCnof: apertura.codigoProgramaCnof,
      cicloProgramaEstudioId: apertura.id,
      cicloProgramaGrupoId: grupo.id,
      numeroGrupo: data.numeroGrupo,
      dni: data.dni,
      nombres: data.nombres,
      apellidos: data.apellidos,
      fechaNacimiento: data.fechaNacimiento,
      fotoUrl
    }
  });
  await upsertMatriculaEstudiante(record.id, apertura, grupo);
  await audit(user, { accion: "CREAR_O_ACTUALIZAR", tablaAfectada: "Estudiante", registroId: record.id, detalle: { dni: data.dni } });
  revalidatePath("/director/estudiantes");
  revalidatePath(`/director/ciclos/${apertura.cicloAcademicoId}/estudiantes`);
  const returnTo = safeReturnPath(formData, `/director/estudiantes/${record.id}`);
  redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}ok=estudiante-guardado`);
}

export async function updateEstudiante(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  await assertDirectorOwnsStudent(user, id);
  const data = parseForm(estudianteSchema, formData);
  const apertura = await requireDirectorOwnsCicloPrograma(user, data.cicloProgramaEstudioId);
  const grupo = assertGrupoDisponible(apertura, data.numeroGrupo);
  const matriculaError = await matriculaModuloError(prisma, id, apertura.codigoProgramaCnof, grupo);
  if (matriculaError) redirectMatriculaModulo(`/director/estudiantes/${id}`, matriculaError);
  const fotoUrl = await saveStudentPhoto(formData, user.cetproId!, data.dni);

  await prisma.estudiante.update({
    where: { id },
    data: {
      codigoProgramaCnof: apertura.codigoProgramaCnof,
      cicloProgramaEstudioId: apertura.id,
      cicloProgramaGrupoId: grupo.id,
      numeroGrupo: data.numeroGrupo,
      dni: data.dni,
      nombres: data.nombres,
      apellidos: data.apellidos,
      fechaNacimiento: data.fechaNacimiento,
      ...(fotoUrl ? { fotoUrl } : {})
    }
  });
  await upsertMatriculaEstudiante(id, apertura, grupo);
  await audit(user, { accion: "EDITAR", tablaAfectada: "Estudiante", registroId: id, detalle: { dni: data.dni } });
  revalidatePath(`/director/estudiantes/${id}`);
  revalidatePath("/director/estudiantes");
  revalidatePath(`/director/ciclos/${apertura.cicloAcademicoId}/estudiantes`);
  redirect(`/director/estudiantes/${id}?ok=estudiante-guardado`);
}

function normalizeImportKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function importValue(row: Record<string, unknown>, keys: string[]) {
  const normalizedKeys = new Set(keys.map(normalizeImportKey));
  for (const [key, value] of Object.entries(row)) {
    if (normalizedKeys.has(normalizeImportKey(key))) return value;
  }
  return "";
}

function importText(value: unknown) {
  return String(value ?? "").trim();
}

function importDni(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(Math.trunc(value)).padStart(8, "0");
  }
  const digits = String(value ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.padStart(8, "0").slice(-8);
}

function importDate(value: unknown) {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "number") {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      return new Date(Date.UTC(parsed.y, parsed.m - 1, parsed.d));
    }
  }

  const text = importText(value);
  if (!text) return null;
  const iso = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) return new Date(`${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}T00:00:00.000Z`);

  const local = text.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (local) return new Date(`${local[3]}-${local[2].padStart(2, "0")}-${local[1].padStart(2, "0")}T00:00:00.000Z`);

  return null;
}

function readStudentRows(buffer: ArrayBuffer) {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: true });
}

export async function importEstudiantesExcel(formData: FormData) {
  const user = await requireDirector();
  const cicloProgramaEstudioId = String(formData.get("cicloProgramaEstudioId") ?? "");
  const numeroGrupo = z.coerce.number().int().min(1).max(50).parse(formData.get("numeroGrupo"));
  const apertura = await requireDirectorOwnsCicloPrograma(user, cicloProgramaEstudioId);
  const grupo = assertGrupoDisponible(apertura, numeroGrupo);

  const archivo = formData.get("archivo");
  if (!(archivo instanceof File) || archivo.size === 0) {
    redirect(`/director/ciclos/${apertura.cicloAcademicoId}/estudiantes?error=archivo`);
  }

  const rows = readStudentRows(await archivo.arrayBuffer());
  let imported = 0;
  let skipped = 0;
  let skippedModuloRepetido = 0;

  for (const row of rows) {
    const dni = importDni(importValue(row, ["dni", "documento", "numero documento", "numero de documento"]));
    const nombres = importText(importValue(row, ["nombres", "nombre"]));
    const apellidos = importText(importValue(row, ["apellidos", "apellido"]));
    const fechaNacimiento = importDate(importValue(row, ["fecha nacimiento", "fecha de nacimiento", "fechaNacimiento", "nacimiento"]));
    const fotoUrl = importText(importValue(row, ["foto url", "foto", "url foto", "fotoUrl"]));

    if (!/^\d{8}$/.test(dni) || !nombres || !apellidos) {
      skipped += 1;
      continue;
    }

    const existingStudent = await prisma.estudiante.findUnique({
      where: {
        cetproId_dni: {
          cetproId: user.cetproId!,
          dni
        }
      },
      select: { id: true }
    });
    if (existingStudent) {
      const matriculaError = await matriculaModuloError(prisma, existingStudent.id, apertura.codigoProgramaCnof, grupo);
      if (matriculaError) {
        skipped += 1;
        skippedModuloRepetido += 1;
        continue;
      }
    }

    const record = await prisma.estudiante.upsert({
      where: {
        cetproId_dni: {
          cetproId: user.cetproId!,
          dni
        }
      },
      update: {
        codigoProgramaCnof: apertura.codigoProgramaCnof,
        cicloProgramaEstudioId: apertura.id,
        cicloProgramaGrupoId: grupo.id,
        numeroGrupo,
        nombres,
        apellidos,
        fechaNacimiento,
        ...(fotoUrl ? { fotoUrl } : {}),
        estado: true
      },
      create: {
        cetproId: user.cetproId!,
        codigoProgramaCnof: apertura.codigoProgramaCnof,
        cicloProgramaEstudioId: apertura.id,
        cicloProgramaGrupoId: grupo.id,
        numeroGrupo,
        dni,
        nombres,
        apellidos,
        fechaNacimiento,
        fotoUrl: fotoUrl || null,
        estado: true
      }
    });
    await upsertMatriculaEstudiante(record.id, apertura, grupo);
    imported += 1;
  }

  await audit(user, {
    accion: "IMPORTAR",
    tablaAfectada: "Estudiante",
    registroId: apertura.id,
    detalle: { cicloProgramaEstudioId: apertura.id, grupo: numeroGrupo, importados: imported, omitidos: skipped, omitidosModuloRepetido: skippedModuloRepetido }
  });
  revalidatePath("/director/estudiantes");
  revalidatePath(`/director/ciclos/${apertura.cicloAcademicoId}/estudiantes`);
  redirect(`/director/ciclos/${apertura.cicloAcademicoId}/estudiantes?ok=estudiante-importado&importados=${imported}&omitidos=${skipped}&omitidosModuloRepetido=${skippedModuloRepetido}`);
}

export async function toggleEstudiante(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  const current = await prisma.estudiante.findFirstOrThrow({ where: { id, cetproId: user.cetproId! } });
  await prisma.estudiante.update({ where: { id }, data: { estado: !current.estado } });
  await audit(user, { accion: current.estado ? "DESACTIVAR" : "ACTIVAR", tablaAfectada: "Estudiante", registroId: id });
  revalidatePath(`/director/estudiantes/${id}`);
  revalidatePath("/director/estudiantes");
  redirect(`/director/estudiantes/${id}?ok=estudiante-estado`);
}

export async function removeEstudianteCurso(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  const matriculaId = String(formData.get("matriculaId") ?? "").trim();
  const returnTo = safeReturnPath(formData, `/director/estudiantes/${id}`);
  const matricula = matriculaId
    ? await prisma.estudianteMatricula.findFirstOrThrow({
        where: {
          id: matriculaId,
          estudianteId: id,
          estudiante: {
            cetproId: user.cetproId!
          }
        },
        include: {
          estudiante: {
            select: {
              id: true,
              dni: true,
              cicloProgramaEstudioId: true,
              cicloProgramaGrupoId: true
            }
          },
          cicloProgramaEstudio: {
            select: {
              cicloAcademicoId: true
            }
          }
        }
      })
    : await prisma.estudianteMatricula.findFirst({
        where: {
          estudianteId: id,
          estado: true,
          estudiante: {
            cetproId: user.cetproId!
          }
        },
        include: {
          estudiante: {
            select: {
              id: true,
              dni: true,
              cicloProgramaEstudioId: true,
              cicloProgramaGrupoId: true
            }
          },
          cicloProgramaEstudio: {
            select: {
              cicloAcademicoId: true
            }
          }
        },
        orderBy: { updatedAt: "desc" }
      });
  const current = await prisma.estudiante.findFirstOrThrow({
    where: { id, cetproId: user.cetproId! },
    select: {
      id: true,
      cicloProgramaEstudioId: true,
      cicloProgramaGrupoId: true
    }
  });

  if (!matricula) {
    redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}ok=estudiante-retirado`);
  }

  await prisma.$transaction(async (tx) => {
    await tx.calificacionModulo.deleteMany({
      where: {
        estudianteId: current.id,
        cicloProgramaGrupoId: matricula.cicloProgramaGrupoId
      }
    });

    await tx.estudianteMatricula.update({
      where: { id: matricula.id },
      data: { estado: false }
    });

    if (current.cicloProgramaGrupoId === matricula.cicloProgramaGrupoId) {
      const nextMatricula = await tx.estudianteMatricula.findFirst({
        where: {
          estudianteId: current.id,
          estado: true,
          id: { not: matricula.id }
        },
        orderBy: { updatedAt: "desc" }
      });
      await tx.estudiante.update({
        where: { id: current.id },
        data: nextMatricula
          ? {
              cicloProgramaEstudioId: nextMatricula.cicloProgramaEstudioId,
              cicloProgramaGrupoId: nextMatricula.cicloProgramaGrupoId,
              numeroGrupo: nextMatricula.numeroGrupo
            }
          : {
              cicloProgramaEstudioId: null,
              cicloProgramaGrupoId: null,
              numeroGrupo: 1
            }
      });
    }
  });

  await audit(user, {
    accion: "RETIRAR_DE_CURSO",
    tablaAfectada: "Estudiante",
    registroId: current.id,
    detalle: {
      dni: matricula.estudiante.dni,
      matriculaId: matricula.id,
      cicloProgramaEstudioId: matricula.cicloProgramaEstudioId,
      cicloProgramaGrupoId: matricula.cicloProgramaGrupoId
    }
  });
  revalidatePath("/director/estudiantes");
  revalidatePath(`/director/estudiantes/${current.id}`);
  if (matricula.cicloProgramaEstudio?.cicloAcademicoId) {
    revalidatePath(`/director/ciclos/${matricula.cicloProgramaEstudio.cicloAcademicoId}/estudiantes`);
  }
  redirect(`${returnTo}${returnTo.includes("?") ? "&" : "?"}ok=estudiante-retirado`);
}

export async function generateTitulo(formData: FormData) {
  const user = await requireDirector();
  const estudianteId = requiredId(String(formData.get("estudianteId") ?? ""));
  const fechaEmision = new Date();

  const estudiante = await prisma.estudiante.findFirst({
    where: {
      id: estudianteId,
      cetproId: user.cetproId!,
      estado: true
    },
    select: {
      id: true,
      dni: true,
      publicToken: true,
      planEstudio: {
        select: {
          codigoProgramaCnof: true,
          nivelFormacionId: true,
          nombrePrograma: true
        }
      }
    }
  });
  if (!estudiante) notFound();

  const tipo = tituloPorNivel(estudiante.planEstudio.nivelFormacionId);
  if (!tipo) redirect("/director/documentos?error=tipo-titulo-invalido");

  const errorTitulo = await tituloError(estudiante, tipo);
  if (errorTitulo) redirect(`/director/documentos?error=${errorTitulo}`);

  const existente = await prisma.documentoAcademico.findFirst({
    where: {
      estudianteId: estudiante.id,
      cetproId: user.cetproId!,
      tipo,
      estado: { not: EstadoDocumento.ANULADO }
    },
    select: { id: true }
  });
  if (existente) redirect(`/director/documentos?existente=${existente.id}`);

  const periodo = await periodoAcademicoParaTitulo(estudiante.id, fechaEmision);
  const numeroDocumento = formatTituloDocumento({
    correlativo: await nextDocumentoCorrelativo(user.cetproId!, fechaEmision, tipo),
    tipo,
    dni: estudiante.dni,
    fechaEmision
  });

  const record = await prisma.documentoAcademico.create({
    data: {
      estudianteId: estudiante.id,
      cetproId: user.cetproId!,
      periodoAcademicoId: periodo.id,
      tipo,
      numeroDocumento,
      nombrePrograma: estudiante.planEstudio.nombrePrograma,
      planEstudioModuloId: null,
      modulo: null,
      nombreModulo: null,
      fechaEmision,
      qrUrl: publicStudentUrl(estudiante.publicToken),
      estado: EstadoDocumento.BORRADOR,
      observacion: "Titulo generado desde modulos completos."
    }
  });

  await audit(user, {
    accion: "GENERAR_TITULO",
    tablaAfectada: "DocumentoAcademico",
    registroId: record.id,
    detalle: { numeroDocumento, estudianteId: estudiante.id, tipo }
  });
  revalidatePath("/director/documentos");
  revalidatePath(`/director/estudiantes/${estudiante.id}`);
  redirect(`/director/documentos?ok=titulo-generado&generado=${record.id}`);
}

const tituloCodesSchema = z.object({
  codigoRegistroUgel: z.string().trim().min(1, "El codigo de registro UGEL es obligatorio.").max(120),
  codigoResolucionRgr: z.string().trim().min(1, "El codigo RGR es obligatorio.").max(160)
});

function cleanTituloCode(value: string, type: "ugel" | "rgr") {
  const withoutPrefix = type === "rgr"
    ? value.replace(/^RGR\s*(?:N[°º.]?\s*)?/i, "")
    : value.replace(/^N[°º.]?\s*/i, "");
  return withoutPrefix.trim().toUpperCase();
}

export async function saveTituloCodes(formData: FormData) {
  const user = await requireDirector();
  const id = requiredId(String(formData.get("id") ?? ""));
  const data = parseForm(tituloCodesSchema, formData);
  const current = await prisma.documentoAcademico.findFirst({
    where: {
      id,
      cetproId: user.cetproId!,
      tipo: { in: [TipoDocumento.TITULO_AUXILIAR_TECNICO, TipoDocumento.TITULO_TECNICO] }
    },
    select: { id: true, estudianteId: true, numeroDocumento: true }
  });
  if (!current) notFound();

  const codigoRegistroUgel = cleanTituloCode(data.codigoRegistroUgel, "ugel");
  const codigoResolucionRgr = cleanTituloCode(data.codigoResolucionRgr, "rgr");
  await prisma.documentoAcademico.update({
    where: { id: current.id },
    data: { codigoRegistroUgel, codigoResolucionRgr }
  });
  await audit(user, {
    accion: "REGISTRAR_CODIGOS_TITULO",
    tablaAfectada: "DocumentoAcademico",
    registroId: current.id,
    detalle: { numeroDocumento: current.numeroDocumento, codigoRegistroUgel, codigoResolucionRgr }
  });
  revalidatePath("/director/documentos");
  revalidatePath(`/director/estudiantes/${current.estudianteId}`);
  redirect("/director/documentos?ok=titulo-codigos");
}

export async function createDocumento(formData: FormData) {
  const user = await requireDirector();
  const { data, estudiante, numeroDocumento, nombrePrograma, modulo, planEstudioModuloId, nombreModulo } = await documentoPayload(user, formData);
  const errorTitulo = await tituloError(estudiante, data.tipo);
  if (errorTitulo) redirect(`/director/documentos/nuevo?error=${errorTitulo}&estudianteId=${estudiante.id}`);

  const record = await prisma.documentoAcademico.create({
    data: {
      ...data,
      cetproId: user.cetproId!,
      numeroDocumento,
      nombrePrograma,
      modulo,
      planEstudioModuloId,
      nombreModulo,
      qrUrl: publicStudentUrl(estudiante.publicToken)
    }
  });
  await audit(user, { accion: "CREAR", tablaAfectada: "DocumentoAcademico", registroId: record.id, detalle: { numeroDocumento, estado: data.estado } });
  revalidatePath("/director/documentos");
  revalidatePath(`/director/estudiantes/${data.estudianteId}`);
  redirect("/director/documentos?ok=certificacion-creada");
}

export async function updateDocumento(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  const current = await assertDirectorOwnsDocument(user, id);
  const { data, estudiante, numeroDocumento, nombrePrograma, modulo, planEstudioModuloId, nombreModulo } = await documentoPayload(user, formData, current.numeroDocumento);
  const errorTitulo = await tituloError(estudiante, data.tipo);
  if (errorTitulo) redirect(`/director/documentos?error=${errorTitulo}&q=${encodeURIComponent(current.numeroDocumento)}`);

  await prisma.documentoAcademico.update({
    where: { id },
    data: {
      ...data,
      cetproId: user.cetproId!,
      numeroDocumento,
      nombrePrograma,
      modulo,
      planEstudioModuloId,
      nombreModulo,
      qrUrl: publicStudentUrl(estudiante.publicToken)
    }
  });
  await audit(user, { accion: "EDITAR", tablaAfectada: "DocumentoAcademico", registroId: id, detalle: { numeroDocumento, estado: data.estado } });
  revalidatePath("/director/documentos");
  revalidatePath(`/director/estudiantes/${data.estudianteId}`);
  redirect("/director/documentos?ok=certificacion-guardada");
}

export async function generateCertificadoModular(formData: FormData) {
  const user = await requireDirector();
  const estudianteId = requiredId(String(formData.get("estudianteId") ?? ""));
  const grupoId = requiredId(String(formData.get("grupoId") ?? ""));
  const fechaEmision = new Date();

  const grupo = await prisma.cicloProgramaGrupo.findFirst({
    where: {
      id: grupoId,
      cicloProgramaEstudio: {
        estado: true,
        cicloAcademico: {
          cetproId: user.cetproId!
        }
      }
    },
    include: {
      cicloProgramaEstudio: {
        include: {
          cicloAcademico: true,
          planEstudio: true
        }
      }
    }
  });
  if (!grupo) notFound();

  if (grupo.cicloProgramaEstudio.cicloAcademico.fechaFin > fechaEmision) {
    redirect("/director/certificados-modulares?error=ciclo-activo");
  }

  const estudiante = await prisma.estudiante.findFirst({
    where: {
      id: estudianteId,
      cetproId: user.cetproId!,
      matriculas: {
        some: {
          cicloProgramaGrupoId: grupo.id,
          estado: true
        }
      },
      estado: true
    },
    select: {
      id: true,
      dni: true,
      publicToken: true
    }
  });
  if (!estudiante) notFound();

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

  const calificaciones = await prisma.calificacionModulo.findMany({
    where: {
      estudianteId: estudiante.id,
      cicloProgramaGrupoId: grupo.id,
      planEstudioModuloUnidadId: { in: modulo.unidades.map((unidad) => unidad.id) },
      calificacion: { not: null }
    },
    select: { planEstudioModuloUnidadId: true }
  });
  const unidadesCalificadas = new Set(calificaciones.map((calificacion) => calificacion.planEstudioModuloUnidadId));
  if (modulo.unidades.some((unidad) => !unidadesCalificadas.has(unidad.id))) {
    redirect("/director/certificados-modulares?error=notas-incompletas");
  }

  const existente = await prisma.documentoAcademico.findFirst({
    where: {
      estudianteId: estudiante.id,
      cetproId: user.cetproId!,
      tipo: TipoDocumento.CERTIFICADO,
      planEstudioModuloId: modulo.id,
      estado: { not: EstadoDocumento.ANULADO }
    },
    select: { id: true }
  });
  if (existente) {
    redirect(`/director/certificados-modulares?existente=${existente.id}`);
  }

  const periodo =
    await prisma.periodoAcademico.findFirst({
      where: {
        nombre: grupo.cicloProgramaEstudio.cicloAcademico.nombre,
        fechaInicio: grupo.cicloProgramaEstudio.cicloAcademico.fechaInicio,
        fechaFin: grupo.cicloProgramaEstudio.cicloAcademico.fechaFin
      },
      select: { id: true }
    }) ??
    await prisma.periodoAcademico.create({
      data: {
        nombre: grupo.cicloProgramaEstudio.cicloAcademico.nombre,
        fechaInicio: grupo.cicloProgramaEstudio.cicloAcademico.fechaInicio,
        fechaFin: grupo.cicloProgramaEstudio.cicloAcademico.fechaFin,
        diasRegistroCertificaciones: 1,
        estado: true
      },
      select: { id: true }
    });

  const numeroDocumento = formatDocumentoModular({
    correlativo: await nextDocumentoCorrelativo(user.cetproId!, fechaEmision, TipoDocumento.CERTIFICADO),
    codigoPrograma: grupo.cicloProgramaEstudio.codigoProgramaCnof,
    modulo: moduloCodeFromNumber(grupo.numeroModulo),
    dni: estudiante.dni,
    fechaEmision
  });

  const record = await prisma.documentoAcademico.create({
    data: {
      estudianteId: estudiante.id,
      cetproId: user.cetproId!,
      periodoAcademicoId: periodo.id,
      tipo: TipoDocumento.CERTIFICADO,
      numeroDocumento,
      nombrePrograma: grupo.cicloProgramaEstudio.planEstudio.nombrePrograma,
      planEstudioModuloId: modulo.id,
      modulo: moduloCodeFromNumber(grupo.numeroModulo),
      nombreModulo: modulo.nombreModulo,
      fechaEmision,
      qrUrl: publicStudentUrl(estudiante.publicToken),
      estado: EstadoDocumento.BORRADOR,
      observacion: `Generado desde notas completas del ciclo ${grupo.cicloProgramaEstudio.cicloAcademico.nombre}.`
    }
  });

  await audit(user, {
    accion: "GENERAR_CERTIFICADO_MODULAR",
    tablaAfectada: "DocumentoAcademico",
    registroId: record.id,
    detalle: { numeroDocumento, estudianteId: estudiante.id, grupoId: grupo.id, modulo: record.modulo }
  });
  revalidatePath("/director/certificados-modulares");
  revalidatePath("/director/documentos");
  revalidatePath(`/director/estudiantes/${estudiante.id}`);
  redirect(`/director/certificados-modulares?ok=certificado-modular&generado=${record.id}`);
}

export async function deleteCertificadoModular(formData: FormData) {
  const user = await requireDirector();
  const id = requiredId(String(formData.get("id") ?? ""));
  const now = new Date();
  const cutoff = new Date(now.getTime() - CERTIFICADO_DELETE_WINDOW_MS);

  const documento = await prisma.documentoAcademico.findFirst({
    where: {
      id,
      cetproId: user.cetproId!,
      tipo: TipoDocumento.CERTIFICADO,
      planEstudioModuloId: { not: null }
    },
    select: {
      id: true,
      estudianteId: true,
      numeroDocumento: true,
      estado: true,
      createdAt: true
    }
  });
  if (!documento) notFound();

  if (documento.estado !== EstadoDocumento.BORRADOR) {
    redirect("/director/certificados-modulares?error=certificado-no-eliminable");
  }
  if (documento.createdAt < cutoff) {
    redirect("/director/certificados-modulares?error=plazo-eliminacion-vencido");
  }

  const deleted = await prisma.documentoAcademico.deleteMany({
    where: {
      id: documento.id,
      cetproId: user.cetproId!,
      tipo: TipoDocumento.CERTIFICADO,
      planEstudioModuloId: { not: null },
      estado: EstadoDocumento.BORRADOR,
      createdAt: { gte: cutoff }
    }
  });
  if (deleted.count !== 1) {
    redirect("/director/certificados-modulares?error=plazo-eliminacion-vencido");
  }

  await audit(user, {
    accion: "ELIMINAR_CERTIFICADO_MODULAR",
    tablaAfectada: "DocumentoAcademico",
    registroId: documento.id,
    detalle: {
      numeroDocumento: documento.numeroDocumento,
      estudianteId: documento.estudianteId,
      creadoEn: documento.createdAt,
      eliminadoEn: now
    }
  });
  revalidatePath("/director/certificados-modulares");
  revalidatePath("/director/documentos");
  revalidatePath(`/director/estudiantes/${documento.estudianteId}`);
  redirect("/director/certificados-modulares?ok=certificado-modular-eliminado");
}

const cicloSchema = z.object({
  nombre: z.string().trim().min(1, "Nombre obligatorio."),
  fechaInicio: z.string().trim().min(1, "Fecha inicial obligatoria.").transform((value) => new Date(`${value}T00:00:00.000Z`)),
  fechaFin: z.string().trim().min(1, "Fecha final obligatoria.").transform((value) => new Date(`${value}T00:00:00.000Z`))
}).refine((value) => value.fechaFin >= value.fechaInicio, {
  path: ["fechaFin"],
  message: "La fecha final no puede ser menor que la fecha inicial."
});

function selectedPlanConfigs(formData: FormData) {
  const codes = [...new Set(formData.getAll("codigoProgramaCnof").map((value) => String(value).trim()).filter(Boolean))];
  return codes.map((codigoProgramaCnof) => {
    const rawGroups = Number.parseInt(String(formData.get(`cantidadGrupos_${codigoProgramaCnof}`) ?? "1"), 10);
    const cantidadGrupos = Number.isFinite(rawGroups) ? Math.min(Math.max(rawGroups, 1), 50) : 1;
    const grupos = Array.from({ length: cantidadGrupos }, (_, index) => {
      const numeroGrupo = index + 1;
      const rawModulo = Number.parseInt(String(formData.get(`moduloGrupo_${codigoProgramaCnof}_${numeroGrupo}`) ?? "1"), 10);
      const numeroModulo = Number.isFinite(rawModulo) ? Math.min(Math.max(rawModulo, 1), 4) : 1;
      const docenteId = String(formData.get(`docenteGrupo_${codigoProgramaCnof}_${numeroGrupo}`) ?? "").trim() || null;
      return { numeroGrupo, numeroModulo, docenteId };
    });
    return { codigoProgramaCnof, cantidadGrupos, grupos };
  });
}

async function assertPlanConfigsValid(cetproId: string, configs: Array<{ codigoProgramaCnof: string; grupos: Array<{ numeroModulo: number; docenteId: string | null }> }>) {
  if (!configs.length) return;
  const docenteIds = [
    ...new Set(configs.flatMap((config) => config.grupos.map((grupo) => grupo.docenteId).filter((value): value is string => Boolean(value))))
  ];
  const [plans, docentes] = await Promise.all([
    prisma.planEstudio.findMany({
      where: {
        codigoProgramaCnof: {
          in: configs.map((config) => config.codigoProgramaCnof)
        },
        estado: true
      },
      select: {
        codigoProgramaCnof: true,
        nivelFormacionId: true
      }
    }),
    docenteIds.length
      ? prisma.usuario.findMany({
          where: {
            id: { in: docenteIds },
            rol: Rol.DOCENTE,
            cetproId
          },
          select: { id: true }
        })
      : Promise.resolve([])
  ]);
  const levelByCode = new Map(plans.map((plan) => [plan.codigoProgramaCnof, plan.nivelFormacionId]));
  const validDocenteIds = new Set(docentes.map((docente) => docente.id));
  if (levelByCode.size !== configs.length) notFound();
  if (docenteIds.some((docenteId) => !validDocenteIds.has(docenteId))) notFound();
  for (const config of configs) {
    const maxModulo = levelByCode.get(config.codigoProgramaCnof) === 2 ? 4 : 2;
    if (config.grupos.some((grupo) => grupo.numeroModulo < 1 || grupo.numeroModulo > maxModulo)) notFound();
  }
}

async function replaceCicloProgramas(
  cetproId: string,
  cicloAcademicoId: string,
  configs: Array<{
    codigoProgramaCnof: string;
    cantidadGrupos: number;
    grupos: Array<{ numeroGrupo: number; numeroModulo: number; docenteId: string | null }>;
  }>
) {
  await assertPlanConfigsValid(cetproId, configs);
  const ciclo = await prisma.cicloAcademico.findFirst({
    where: { id: cicloAcademicoId, cetproId },
    select: { id: true }
  });
  if (!ciclo) notFound();

  await prisma.$transaction(async (tx) => {
    const selectedCodes = configs.map((config) => config.codigoProgramaCnof);
    const obsoleteAperturas = await tx.cicloProgramaEstudio.findMany({
      where: {
        cicloAcademicoId,
        ...(selectedCodes.length ? { codigoProgramaCnof: { notIn: selectedCodes } } : {})
      },
      include: { _count: { select: { estudiantes: true, matriculas: true } } }
    });

    for (const apertura of obsoleteAperturas) {
      if (apertura._count.estudiantes > 0 || apertura._count.matriculas > 0) {
        await tx.cicloProgramaEstudio.update({ where: { id: apertura.id }, data: { estado: false } });
      } else {
        await tx.cicloProgramaEstudio.delete({ where: { id: apertura.id } });
      }
    }

    for (const config of configs) {
      const apertura = await tx.cicloProgramaEstudio.upsert({
        where: {
          cicloAcademicoId_codigoProgramaCnof: {
            cicloAcademicoId,
            codigoProgramaCnof: config.codigoProgramaCnof
          }
        },
        update: {
          cantidadGrupos: config.cantidadGrupos,
          estado: true
        },
        create: {
          cicloAcademicoId,
          codigoProgramaCnof: config.codigoProgramaCnof,
          cantidadGrupos: config.cantidadGrupos
        }
      });

      for (const grupo of config.grupos) {
        await tx.cicloProgramaGrupo.upsert({
          where: {
            cicloProgramaEstudioId_numeroGrupo: {
              cicloProgramaEstudioId: apertura.id,
              numeroGrupo: grupo.numeroGrupo
            }
          },
          update: {
            numeroModulo: grupo.numeroModulo,
            docenteId: grupo.docenteId
          },
          create: {
            cicloProgramaEstudioId: apertura.id,
            numeroGrupo: grupo.numeroGrupo,
            numeroModulo: grupo.numeroModulo,
            docenteId: grupo.docenteId
          }
        });
      }

      await tx.cicloProgramaGrupo.deleteMany({
        where: {
          cicloProgramaEstudioId: apertura.id,
          numeroGrupo: { notIn: config.grupos.map((grupo) => grupo.numeroGrupo) },
          estudiantes: { none: {} },
          matriculas: { none: {} }
        }
      });
    }
  });
}

export async function createCicloAcademico(formData: FormData) {
  const user = await requireDirector();
  const data = parseForm(cicloSchema, formData);
  const configs = selectedPlanConfigs(formData);
  const existing = await prisma.cicloAcademico.findUnique({
    where: { cetproId_nombre: { cetproId: user.cetproId!, nombre: data.nombre } },
    select: { id: true }
  });
  const record = existing
    ? await prisma.cicloAcademico.update({
        where: { id: existing.id },
        data: {
          fechaInicio: data.fechaInicio,
          fechaFin: data.fechaFin,
          estado: true
        }
      })
    : await prisma.cicloAcademico.create({
        data: {
          cetproId: user.cetproId!,
          nombre: data.nombre,
          fechaInicio: data.fechaInicio,
          fechaFin: data.fechaFin
        }
      });
  await replaceCicloProgramas(user.cetproId!, record.id, configs);
  await audit(user, {
    accion: existing ? "EDITAR" : "CREAR",
    tablaAfectada: "CicloAcademico",
    registroId: record.id,
    detalle: {
      nombre: data.nombre,
      programas: configs.length,
      grupos: configs.reduce((sum, config) => sum + config.cantidadGrupos, 0)
    }
  });
  revalidatePath("/director/ciclos");
  revalidatePath("/director/dashboard");
  revalidatePath("/director/estudiantes/nuevo");
  redirect(`/director/ciclos?ok=${existing ? "ciclo-guardado" : "ciclo-creado"}`);
}

export async function updateCicloAcademico(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  const data = parseForm(cicloSchema, formData);
  const configs = selectedPlanConfigs(formData);
  const current = await prisma.cicloAcademico.findFirstOrThrow({ where: { id, cetproId: user.cetproId! } });
  await prisma.cicloAcademico.update({
    where: { id },
    data: {
      nombre: data.nombre,
      fechaInicio: data.fechaInicio,
      fechaFin: data.fechaFin
    }
  });
  await prisma.periodoAcademico.updateMany({
    where: {
      nombre: current.nombre,
      fechaInicio: current.fechaInicio,
      fechaFin: current.fechaFin
    },
    data: {
      nombre: data.nombre,
      fechaInicio: data.fechaInicio,
      fechaFin: data.fechaFin
    }
  });
  await replaceCicloProgramas(user.cetproId!, id, configs);
  await audit(user, {
    accion: "EDITAR",
    tablaAfectada: "CicloAcademico",
    registroId: id,
    detalle: {
      nombre: data.nombre,
      programas: configs.length,
      grupos: configs.reduce((sum, config) => sum + config.cantidadGrupos, 0)
    }
  });
  revalidatePath("/director/ciclos");
  revalidatePath("/director/dashboard");
  revalidatePath("/director/estudiantes/nuevo");
  redirect("/director/ciclos?ok=ciclo-guardado");
}

const estadoActionSchema = z.object({
  id: z.string().min(1),
  estado: z.nativeEnum(EstadoDocumento),
  observacion: z.string().trim().optional().transform((value) => value || null)
});

export async function changeDocumentoEstado(formData: FormData) {
  const user = await requireDirector();
  const parsed = parseForm(estadoActionSchema, formData);
  await assertDirectorOwnsDocument(user, parsed.id);
  await prisma.documentoAcademico.update({
    where: { id: parsed.id },
    data: {
      estado: parsed.estado,
      observacion: parsed.observacion
    }
  });
  const action =
    parsed.estado === EstadoDocumento.VALIDADO
      ? "VALIDAR"
      : parsed.estado === EstadoDocumento.ANULADO
        ? "ANULAR"
        : parsed.estado === EstadoDocumento.OBSERVADO
          ? "OBSERVAR"
          : "ACTUALIZAR_ESTADO";
  await audit(user, { accion: action, tablaAfectada: "DocumentoAcademico", registroId: parsed.id, detalle: parsed });
  revalidatePath("/director/documentos");
  redirect("/director/documentos?ok=certificacion-estado");
}
