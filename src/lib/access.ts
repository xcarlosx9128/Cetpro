import { EstadoDocumento, Prisma, Rol } from "@prisma/client";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/session";

const none = "__sin_acceso__";

export function cetproScope(user: CurrentUser): Prisma.CetproWhereInput {
  if (user.rol === Rol.ADMINISTRADOR || user.rol === Rol.ESPECIALISTA_DREL) return {};
  if (user.rol === Rol.ESPECIALISTA_UGEL) return { ugelId: user.ugelId ?? none };
  return { id: user.cetproId ?? none };
}

export function estudianteScope(user: CurrentUser): Prisma.EstudianteWhereInput {
  if (user.rol === Rol.ADMINISTRADOR || user.rol === Rol.ESPECIALISTA_DREL) return {};
  if (user.rol === Rol.ESPECIALISTA_UGEL) return { cetpro: { ugelId: user.ugelId ?? none } };
  return { cetproId: user.cetproId ?? none };
}

export function documentoScope(user: CurrentUser): Prisma.DocumentoAcademicoWhereInput {
  if (user.rol === Rol.ADMINISTRADOR || user.rol === Rol.ESPECIALISTA_DREL) return {};
  if (user.rol === Rol.ESPECIALISTA_UGEL) return { cetpro: { ugelId: user.ugelId ?? none } };
  return { cetproId: user.cetproId ?? none };
}

export async function assertCanAccessCetpro(user: CurrentUser, cetproId: string) {
  if (user.rol === Rol.ADMINISTRADOR || user.rol === Rol.ESPECIALISTA_DREL) return;
  if (user.rol === Rol.DIRECTOR && user.cetproId === cetproId) return;
  if (user.rol === Rol.ESPECIALISTA_UGEL && user.ugelId) {
    const exists = await prisma.cetpro.count({
      where: { id: cetproId, ugelId: user.ugelId }
    });
    if (exists) return;
  }
  notFound();
}

export async function assertDirectorOwnsStudent(user: CurrentUser, estudianteId: string) {
  if (user.rol !== Rol.DIRECTOR || !user.cetproId) notFound();
  const estudiante = await prisma.estudiante.findFirst({
    where: { id: estudianteId, cetproId: user.cetproId },
    select: { id: true, cetproId: true }
  });
  if (!estudiante) notFound();
  return estudiante;
}

export async function assertDirectorOwnsDocument(user: CurrentUser, documentoId: string) {
  if (user.rol !== Rol.DIRECTOR || !user.cetproId) notFound();
  const documento = await prisma.documentoAcademico.findFirst({
    where: { id: documentoId, cetproId: user.cetproId },
    select: { id: true, cetproId: true, estado: true, numeroDocumento: true }
  });
  if (!documento) notFound();
  return documento;
}

export function validatedPublicDocumentWhere(estudianteId: string) {
  return {
    estudianteId,
    estado: EstadoDocumento.VALIDADO
  } satisfies Prisma.DocumentoAcademicoWhereInput;
}
