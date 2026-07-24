"use server";

import { Rol } from "@prisma/client";
import bcrypt from "bcrypt";
import { revalidatePath } from "next/cache";

import { audit } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import {
  cetproSchema,
  parseForm,
  parseId,
  periodoSchema,
  ugelSchema,
  usuarioSchema,
  usuarioUpdateSchema
} from "@/lib/validation";

export async function createUgel(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const data = parseForm(ugelSchema, formData);
  const record = await prisma.ugel.create({ data });
  await audit(user, { accion: "CREAR", tablaAfectada: "Ugel", registroId: record.id, detalle: data });
  revalidatePath("/admin/ugel");
}

export async function updateUgel(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const id = parseId(formData);
  const data = parseForm(ugelSchema, formData);
  await prisma.ugel.update({ where: { id }, data });
  await audit(user, { accion: "EDITAR", tablaAfectada: "Ugel", registroId: id, detalle: data });
  revalidatePath("/admin/ugel");
}

export async function toggleUgel(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const id = parseId(formData);
  const current = await prisma.ugel.findUniqueOrThrow({ where: { id } });
  await prisma.ugel.update({ where: { id }, data: { estado: !current.estado } });
  await audit(user, { accion: current.estado ? "DESACTIVAR" : "ACTIVAR", tablaAfectada: "Ugel", registroId: id });
  revalidatePath("/admin/ugel");
}

export async function createCetpro(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const data = parseForm(cetproSchema, formData);
  const record = await prisma.cetpro.create({ data });
  await audit(user, { accion: "CREAR", tablaAfectada: "Cetpro", registroId: record.id, detalle: data });
  revalidatePath("/admin/cetpros");
}

export async function updateCetpro(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const id = parseId(formData);
  const data = parseForm(cetproSchema, formData);
  await prisma.cetpro.update({ where: { id }, data });
  await audit(user, { accion: "EDITAR", tablaAfectada: "Cetpro", registroId: id, detalle: data });
  revalidatePath("/admin/cetpros");
}

export async function toggleCetpro(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const id = parseId(formData);
  const current = await prisma.cetpro.findUniqueOrThrow({ where: { id } });
  await prisma.cetpro.update({ where: { id }, data: { estado: !current.estado } });
  await audit(user, { accion: current.estado ? "DESACTIVAR" : "ACTIVAR", tablaAfectada: "Cetpro", registroId: id });
  revalidatePath("/admin/cetpros");
}

export async function createUsuario(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const parsed = parseForm(usuarioSchema, formData);
  const record = await prisma.usuario.create({
    data: {
      dni: parsed.dni,
      nombres: parsed.nombres,
      apellidos: parsed.apellidos,
      correo: parsed.correo,
      celular: parsed.celular,
      rol: parsed.rol,
      cetproId: parsed.rol === Rol.DIRECTOR || parsed.rol === Rol.DOCENTE ? parsed.cetproId : null,
      ugelId: parsed.rol === Rol.ESPECIALISTA_UGEL ? parsed.ugelId : null,
      passwordHash: await bcrypt.hash(parsed.password, 12)
    }
  });
  await audit(user, {
    accion: "CREAR",
    tablaAfectada: "Usuario",
    registroId: record.id,
    detalle: { dni: parsed.dni, correo: parsed.correo, rol: parsed.rol }
  });
  revalidatePath("/admin/usuarios");
}

export async function toggleUsuario(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const id = parseId(formData);
  const current = await prisma.usuario.findUniqueOrThrow({ where: { id } });
  if (id === user.id && current.estado) {
    throw new Error("No puedes desactivar la cuenta con la que tienes la sesion iniciada.");
  }
  await prisma.usuario.update({ where: { id }, data: { estado: !current.estado } });
  await audit(user, { accion: current.estado ? "DESACTIVAR" : "ACTIVAR", tablaAfectada: "Usuario", registroId: id });
  revalidatePath("/admin/usuarios");
}

export async function updateUsuario(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const id = parseId(formData);
  const parsed = parseForm(usuarioUpdateSchema, formData);
  const current = await prisma.usuario.findUniqueOrThrow({ where: { id } });

  if (id === user.id && parsed.rol !== Rol.ADMINISTRADOR) {
    throw new Error("No puedes cambiar el rol de la cuenta con la que tienes la sesion iniciada.");
  }

  const passwordHash = parsed.password ? await bcrypt.hash(parsed.password, 12) : current.passwordHash;
  await prisma.usuario.update({
    where: { id },
    data: {
      dni: parsed.dni,
      nombres: parsed.nombres,
      apellidos: parsed.apellidos,
      correo: parsed.correo,
      celular: parsed.celular,
      rol: parsed.rol,
      cetproId: parsed.rol === Rol.DIRECTOR || parsed.rol === Rol.DOCENTE ? parsed.cetproId : null,
      ugelId: parsed.rol === Rol.ESPECIALISTA_UGEL ? parsed.ugelId : null,
      passwordHash
    }
  });
  await audit(user, {
    accion: "EDITAR",
    tablaAfectada: "Usuario",
    registroId: id,
    detalle: {
      dni: parsed.dni,
      correo: parsed.correo,
      rolAnterior: current.rol,
      rol: parsed.rol,
      contrasenaActualizada: Boolean(parsed.password)
    }
  });
  revalidatePath("/admin/usuarios");
}

export async function createPeriodo(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const data = parseForm(periodoSchema, formData);
  const record = await prisma.periodoAcademico.create({ data });
  await audit(user, { accion: "CREAR", tablaAfectada: "PeriodoAcademico", registroId: record.id, detalle: data });
  revalidatePath("/admin/periodos");
}

export async function updatePeriodo(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const id = parseId(formData);
  const data = parseForm(periodoSchema, formData);
  await prisma.periodoAcademico.update({ where: { id }, data });
  await audit(user, { accion: "EDITAR", tablaAfectada: "PeriodoAcademico", registroId: id, detalle: data });
  revalidatePath("/admin/periodos");
}

export async function togglePeriodo(formData: FormData) {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const id = parseId(formData);
  const current = await prisma.periodoAcademico.findUniqueOrThrow({ where: { id } });
  await prisma.periodoAcademico.update({ where: { id }, data: { estado: !current.estado } });
  await audit(user, { accion: current.estado ? "DESACTIVAR" : "ACTIVAR", tablaAfectada: "PeriodoAcademico", registroId: id });
  revalidatePath("/admin/periodos");
}
