"use server";

import { EstadoDocumento, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { assertDirectorOwnsDocument, assertDirectorOwnsStudent } from "@/lib/access";
import { audit } from "@/lib/audit";
import { isCertificationWindowActive } from "@/lib/periodos";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import {
  cetproSchema,
  documentoSchema,
  estudianteSchema,
  parseForm,
  parseId,
  programaSchema
} from "@/lib/validation";

function publicStudentUrl(token: string) {
  const base = process.env.APP_PUBLIC_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/verificar/${token}`;
}

async function requireDirector() {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  return user;
}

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

export async function updateOwnCetpro(formData: FormData) {
  const user = await requireDirector();
  const parsed = parseForm(cetproSchema, formData);
  await prisma.cetpro.update({
    where: { id: user.cetproId! },
    data: {
      nombre: parsed.nombre,
      codigoModular: parsed.codigoModular,
      direccion: parsed.direccion,
      distrito: parsed.distrito,
      provincia: parsed.provincia
    }
  });
  await audit(user, { accion: "EDITAR", tablaAfectada: "Cetpro", registroId: user.cetproId!, detalle: parsed });
  revalidatePath("/director/cetpro");
}

export async function createPrograma(formData: FormData) {
  const user = await requireDirector();
  const data = parseForm(programaSchema, formData);
  const record = await prisma.programaEstudio.create({
    data: { ...data, cetproId: user.cetproId! }
  });
  await audit(user, { accion: "CREAR", tablaAfectada: "ProgramaEstudio", registroId: record.id, detalle: data });
  revalidatePath("/director/programas");
}

export async function updatePrograma(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  const data = parseForm(programaSchema, formData);
  await prisma.programaEstudio.findFirstOrThrow({ where: { id, cetproId: user.cetproId! } });
  await prisma.programaEstudio.update({ where: { id }, data });
  await audit(user, { accion: "EDITAR", tablaAfectada: "ProgramaEstudio", registroId: id, detalle: data });
  revalidatePath("/director/programas");
}

export async function togglePrograma(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  const current = await prisma.programaEstudio.findFirstOrThrow({
    where: { id, cetproId: user.cetproId! }
  });
  await prisma.programaEstudio.update({ where: { id }, data: { estado: !current.estado } });
  await audit(user, { accion: current.estado ? "DESACTIVAR" : "ACTIVAR", tablaAfectada: "ProgramaEstudio", registroId: id });
  revalidatePath("/director/programas");
}

export async function createEstudiante(formData: FormData) {
  const user = await requireDirector();
  const data = parseForm(estudianteSchema, formData);
  const programa = await prisma.programaEstudio.findFirst({
    where: { id: data.programaEstudioId, cetproId: user.cetproId! },
    select: { id: true }
  });
  if (!programa) notFound();

  const record = await prisma.estudiante.create({
    data: { ...data, cetproId: user.cetproId! }
  });
  await audit(user, { accion: "CREAR", tablaAfectada: "Estudiante", registroId: record.id, detalle: { dni: data.dni } });
  revalidatePath("/director/estudiantes");
  redirect(`/director/estudiantes/${record.id}`);
}

export async function updateEstudiante(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  await assertDirectorOwnsStudent(user, id);
  const data = parseForm(estudianteSchema, formData);
  const programa = await prisma.programaEstudio.findFirst({
    where: { id: data.programaEstudioId, cetproId: user.cetproId! },
    select: { id: true }
  });
  if (!programa) notFound();

  await prisma.estudiante.update({ where: { id }, data });
  await audit(user, { accion: "EDITAR", tablaAfectada: "Estudiante", registroId: id, detalle: { dni: data.dni } });
  revalidatePath(`/director/estudiantes/${id}`);
  revalidatePath("/director/estudiantes");
}

export async function toggleEstudiante(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  const current = await prisma.estudiante.findFirstOrThrow({ where: { id, cetproId: user.cetproId! } });
  await prisma.estudiante.update({ where: { id }, data: { estado: !current.estado } });
  await audit(user, { accion: current.estado ? "DESACTIVAR" : "ACTIVAR", tablaAfectada: "Estudiante", registroId: id });
  revalidatePath(`/director/estudiantes/${id}`);
  revalidatePath("/director/estudiantes");
}

export async function createDocumento(formData: FormData) {
  const user = await requireDirector();
  const data = parseForm(documentoSchema, formData);
  await requireActiveCertificationPeriod(data.periodoAcademicoId);
  const estudiante = await prisma.estudiante.findFirst({
    where: { id: data.estudianteId, cetproId: user.cetproId! },
    select: { id: true, publicToken: true }
  });
  if (!estudiante) notFound();

  const record = await prisma.documentoAcademico.create({
    data: {
      ...data,
      cetproId: user.cetproId!,
      qrUrl: publicStudentUrl(estudiante.publicToken)
    }
  });
  await audit(user, { accion: "CREAR", tablaAfectada: "DocumentoAcademico", registroId: record.id, detalle: { numeroDocumento: data.numeroDocumento, estado: data.estado } });
  revalidatePath("/director/documentos");
  revalidatePath(`/director/estudiantes/${data.estudianteId}`);
  redirect("/director/documentos");
}

export async function updateDocumento(formData: FormData) {
  const user = await requireDirector();
  const id = parseId(formData);
  await assertDirectorOwnsDocument(user, id);
  const data = parseForm(documentoSchema, formData);
  await requireActiveCertificationPeriod(data.periodoAcademicoId);
  const estudiante = await prisma.estudiante.findFirst({
    where: { id: data.estudianteId, cetproId: user.cetproId! },
    select: { id: true, publicToken: true }
  });
  if (!estudiante) notFound();

  await prisma.documentoAcademico.update({
    where: { id },
    data: {
      ...data,
      cetproId: user.cetproId!,
      qrUrl: publicStudentUrl(estudiante.publicToken)
    }
  });
  await audit(user, { accion: "EDITAR", tablaAfectada: "DocumentoAcademico", registroId: id, detalle: { numeroDocumento: data.numeroDocumento, estado: data.estado } });
  revalidatePath("/director/documentos");
  revalidatePath(`/director/estudiantes/${data.estudianteId}`);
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
}
