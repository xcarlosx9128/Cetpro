"use server";

import { EstadoSolicitudMatricula, Prisma, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { audit } from "@/lib/audit";
import { matriculaModuloError } from "@/lib/matriculas";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const solicitudMatriculaSchema = z.object({
  dni: z.string().trim().regex(/^\d{8}$/),
  nombres: z.string().trim().min(1).max(120),
  apellidos: z.string().trim().min(1).max(120),
  fechaNacimiento: z.string().trim().optional().transform((value, ctx) => {
    if (!value) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      ctx.addIssue({ code: "custom", message: "Fecha de nacimiento invalida." });
      return z.NEVER;
    }
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value || date > new Date()) {
      ctx.addIssue({ code: "custom", message: "Fecha de nacimiento invalida." });
      return z.NEVER;
    }
    return date;
  }),
  observacion: z.string().trim().max(500).optional().transform((value) => value || null)
});

async function requireDocenteGrupo(grupoId: string) {
  const user = await requireUser([Rol.DOCENTE]);
  if (!user.cetproId) notFound();

  const grupo = await prisma.cicloProgramaGrupo.findFirst({
    where: {
      id: grupoId,
      docenteId: user.id,
      cicloProgramaEstudio: {
        estado: true,
        cicloAcademico: {
          cetproId: user.cetproId,
          estado: true
        }
      }
    },
    select: {
      id: true,
      cicloProgramaEstudio: {
        select: {
          codigoProgramaCnof: true
        }
      },
      numeroGrupo: true,
      numeroModulo: true
    }
  });

  if (!grupo) notFound();
  return { user, grupo };
}

export async function createSolicitudMatricula(formData: FormData) {
  const grupoId = String(formData.get("grupoId") ?? "").trim();
  const { user, grupo } = await requireDocenteGrupo(grupoId);
  const returnTo = `/docente/grupos/${grupo.id}/matriculas`;
  const parsed = solicitudMatriculaSchema.safeParse({
    dni: formData.get("dni"),
    nombres: formData.get("nombres"),
    apellidos: formData.get("apellidos"),
    fechaNacimiento: formData.get("fechaNacimiento"),
    observacion: formData.get("observacion")
  });

  if (!parsed.success) redirect(`${returnTo}?error=datos-invalidos`);

  const data = parsed.data;
  const codigoProgramaCnof = grupo.cicloProgramaEstudio.codigoProgramaCnof;
  const estudiante = await prisma.estudiante.findUnique({
    where: {
      cetproId_dni: {
        cetproId: user.cetproId!,
        dni: data.dni
      }
    },
    select: {
      id: true,
      matriculas: {
        where: {
          cicloProgramaGrupoId: grupo.id,
          estado: true
        },
        select: { id: true },
        take: 1
      }
    }
  });

  if (estudiante?.matriculas.length) {
    redirect(`${returnTo}?error=ya-matriculado`);
  }

  if (estudiante) {
    const moduloError = await matriculaModuloError(prisma, estudiante.id, codigoProgramaCnof, {
      id: grupo.id,
      numeroModulo: grupo.numeroModulo
    });
    if (moduloError) redirect(`${returnTo}?error=${moduloError}`);
  }

  const clavePendiente = `${user.cetproId}:${data.dni}:${codigoProgramaCnof}:${grupo.numeroModulo}`;
  const solicitud = await prisma.solicitudMatricula.create({
    data: {
      cetproId: user.cetproId!,
      cicloProgramaGrupoId: grupo.id,
      solicitadoPorId: user.id,
      dni: data.dni,
      nombres: data.nombres,
      apellidos: data.apellidos,
      fechaNacimiento: data.fechaNacimiento,
      codigoProgramaCnof,
      numeroGrupo: grupo.numeroGrupo,
      numeroModulo: grupo.numeroModulo,
      observacionDocente: data.observacion,
      estado: EstadoSolicitudMatricula.PENDIENTE,
      clavePendiente
    }
  }).catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      redirect(`${returnTo}?error=solicitud-pendiente`);
    }
    throw error;
  });

  await audit(user, {
    accion: "SOLICITAR_MATRICULA",
    tablaAfectada: "SolicitudMatricula",
    registroId: solicitud.id,
    detalle: {
      grupoId: grupo.id,
      dni: data.dni,
      codigoProgramaCnof,
      numeroGrupo: grupo.numeroGrupo,
      numeroModulo: grupo.numeroModulo
    }
  });
  revalidatePath(returnTo);
  revalidatePath("/docente/dashboard");
  revalidatePath("/director/matriculas");
  revalidatePath("/director/estudiantes");
  revalidatePath("/director/dashboard");
  redirect(`${returnTo}?ok=solicitud-enviada`);
}

function parseCalificacion(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const parsed = Number.parseInt(text, 10);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 20) return null;
  return parsed;
}

export async function saveCalificacionesModulo(formData: FormData) {
  const grupoId = String(formData.get("grupoId") ?? "");
  const { user, grupo } = await requireDocenteGrupo(grupoId);

  const [estudiantes, unidades] = await Promise.all([
    prisma.estudianteMatricula.findMany({
      where: {
        cicloProgramaGrupoId: grupo.id,
        estado: true,
        estudiante: {
          cetproId: user.cetproId!,
          estado: true
        }
      },
      select: { estudianteId: true }
    }),
    prisma.planEstudioModuloUnidad.findMany({
      where: {
        estado: true,
        modulo: {
          codigoProgramaCnof: grupo.cicloProgramaEstudio.codigoProgramaCnof,
          numeroModulo: grupo.numeroModulo,
          estado: true
        }
      },
      select: { id: true }
    })
  ]);

  const estudianteIds = new Set(estudiantes.map((matricula) => matricula.estudianteId));
  const unidadIds = new Set(unidades.map((unidad) => unidad.id));
  if (!estudianteIds.size || !unidadIds.size) notFound();

  let guardadas = 0;
  await prisma.$transaction(async (tx) => {
    for (const estudianteId of estudianteIds) {
      for (const unidadId of unidadIds) {
        const calificacion = parseCalificacion(formData.get(`nota_${estudianteId}_${unidadId}`));
        if (calificacion === null) continue;
        await tx.calificacionModulo.upsert({
          where: {
            estudianteId_cicloProgramaGrupoId_planEstudioModuloUnidadId: {
              estudianteId,
              cicloProgramaGrupoId: grupo.id,
              planEstudioModuloUnidadId: unidadId
            }
          },
          update: { calificacion },
          create: {
            estudianteId,
            cicloProgramaGrupoId: grupo.id,
            planEstudioModuloUnidadId: unidadId,
            calificacion
          }
        });
        guardadas += 1;
      }
    }
  });

  await audit(user, {
    accion: "REGISTRAR_NOTAS",
    tablaAfectada: "CalificacionModulo",
    registroId: grupo.id,
    detalle: { grupoId: grupo.id, calificaciones: guardadas }
  });
  revalidatePath(`/docente/grupos/${grupo.id}/notas`);
  revalidatePath("/docente/dashboard");
  redirect(`/docente/grupos/${grupo.id}/notas?ok=notas-guardadas`);
}
