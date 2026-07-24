"use server";

import { EstadoSolicitudMatricula, Prisma, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { matriculaModuloError } from "@/lib/matriculas";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const resolutionSchema = z.object({
  id: z.string().trim().min(1),
  decision: z.enum(["APROBAR", "RECHAZAR"]),
  observacion: z.string().trim().max(500, "La observacion no puede superar 500 caracteres.").optional()
}).superRefine((value, ctx) => {
  if (value.decision === "RECHAZAR" && (!value.observacion || value.observacion.length < 3)) {
    ctx.addIssue({
      code: "custom",
      path: ["observacion"],
      message: "Indica el motivo del rechazo."
    });
  }
});

type ResolutionErrorCode =
  | "solicitud-no-disponible"
  | "destino-no-disponible"
  | "destino-modificado"
  | "modulo-aprobado"
  | "modulo-matriculado";

class ResolutionError extends Error {
  constructor(readonly code: ResolutionErrorCode) {
    super(code);
    this.name = "ResolutionError";
  }
}

async function requireDirector() {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  return user;
}

async function serializableTransaction<T>(
  callback: (tx: Prisma.TransactionClient) => Promise<T>
) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(callback, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable
      });
    } catch (error) {
      const canRetry =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034" &&
        attempt < 2;
      if (!canRetry) throw error;
    }
  }

  throw new Error("No se pudo completar la transaccion serializable.");
}

export async function resolveSolicitudMatricula(formData: FormData) {
  const user = await requireDirector();
  const parsed = resolutionSchema.safeParse({
    id: formData.get("id"),
    decision: formData.get("decision"),
    observacion: formData.get("observacion")
  });

  if (!parsed.success) {
    redirect("/director/matriculas?error=datos-invalidos");
  }

  const { id, decision } = parsed.data;
  const observacion = parsed.data.observacion || null;

  let result: {
    decision: "APROBAR" | "RECHAZAR";
    grupoId: string | null;
    cicloAcademicoId: string | null;
  };

  try {
    result = await serializableTransaction(async (tx) => {
      const solicitud = await tx.solicitudMatricula.findFirst({
        where: {
          id,
          cetproId: user.cetproId!,
          estado: EstadoSolicitudMatricula.PENDIENTE
        },
        include: {
          grupo: {
            include: {
              cicloProgramaEstudio: {
                include: {
                  cicloAcademico: true
                }
              }
            }
          }
        }
      });

      if (!solicitud) {
        throw new ResolutionError("solicitud-no-disponible");
      }

      const revisadoAt = new Date();
      const grupo = solicitud.grupo;
      const cicloAcademicoId = grupo?.cicloProgramaEstudio.cicloAcademicoId ?? null;

      if (decision === "RECHAZAR") {
        const transition = await tx.solicitudMatricula.updateMany({
          where: {
            id: solicitud.id,
            cetproId: user.cetproId!,
            estado: EstadoSolicitudMatricula.PENDIENTE
          },
          data: {
            estado: EstadoSolicitudMatricula.RECHAZADA,
            clavePendiente: null,
            revisadoPorId: user.id,
            revisadoAt,
            observacionRevision: observacion,
            estudianteId: null,
            matriculaId: null
          }
        });

        if (transition.count !== 1) {
          throw new ResolutionError("solicitud-no-disponible");
        }

        await tx.auditoria.create({
          data: {
            usuarioId: user.id,
            accion: "RECHAZAR_MATRICULA",
            tablaAfectada: "SolicitudMatricula",
            registroId: solicitud.id,
            detalle: JSON.stringify({
              dni: solicitud.dni,
              grupoId: solicitud.cicloProgramaGrupoId,
              solicitadoPorId: solicitud.solicitadoPorId,
              motivo: observacion
            })
          }
        });

        return {
          decision,
          grupoId: solicitud.cicloProgramaGrupoId,
          cicloAcademicoId
        };
      }

      if (
        !grupo ||
        !grupo.cicloProgramaEstudio.estado ||
        !grupo.cicloProgramaEstudio.cicloAcademico.estado ||
        grupo.cicloProgramaEstudio.cicloAcademico.cetproId !== user.cetproId
      ) {
        throw new ResolutionError("destino-no-disponible");
      }

      if (
        grupo.numeroGrupo !== solicitud.numeroGrupo ||
        grupo.numeroModulo !== solicitud.numeroModulo ||
        grupo.cicloProgramaEstudio.codigoProgramaCnof !== solicitud.codigoProgramaCnof
      ) {
        throw new ResolutionError("destino-modificado");
      }

      const existingStudent = await tx.estudiante.findUnique({
        where: {
          cetproId_dni: {
            cetproId: user.cetproId!,
            dni: solicitud.dni
          }
        }
      });

      if (existingStudent) {
        const enrollmentError = await matriculaModuloError(
          tx,
          existingStudent.id,
          solicitud.codigoProgramaCnof,
          { id: grupo.id, numeroModulo: grupo.numeroModulo }
        );
        if (enrollmentError) throw new ResolutionError(enrollmentError);
      }

      const estudiante = existingStudent
        ? await tx.estudiante.update({
            where: { id: existingStudent.id },
            data: {
              codigoProgramaCnof: solicitud.codigoProgramaCnof,
              cicloProgramaEstudioId: grupo.cicloProgramaEstudioId,
              cicloProgramaGrupoId: grupo.id,
              numeroGrupo: grupo.numeroGrupo,
              estado: true
            }
          })
        : await tx.estudiante.create({
            data: {
              cetproId: user.cetproId!,
              codigoProgramaCnof: solicitud.codigoProgramaCnof,
              cicloProgramaEstudioId: grupo.cicloProgramaEstudioId,
              cicloProgramaGrupoId: grupo.id,
              numeroGrupo: grupo.numeroGrupo,
              dni: solicitud.dni,
              nombres: solicitud.nombres,
              apellidos: solicitud.apellidos,
              fechaNacimiento: solicitud.fechaNacimiento,
              estado: true
            }
          });

      const matricula = await tx.estudianteMatricula.upsert({
        where: {
          estudianteId_cicloProgramaGrupoId: {
            estudianteId: estudiante.id,
            cicloProgramaGrupoId: grupo.id
          }
        },
        update: {
          cicloProgramaEstudioId: grupo.cicloProgramaEstudioId,
          numeroGrupo: grupo.numeroGrupo,
          estado: true
        },
        create: {
          estudianteId: estudiante.id,
          cicloProgramaEstudioId: grupo.cicloProgramaEstudioId,
          cicloProgramaGrupoId: grupo.id,
          numeroGrupo: grupo.numeroGrupo,
          estado: true
        }
      });

      const transition = await tx.solicitudMatricula.updateMany({
        where: {
          id: solicitud.id,
          cetproId: user.cetproId!,
          estado: EstadoSolicitudMatricula.PENDIENTE
        },
        data: {
          estado: EstadoSolicitudMatricula.APROBADA,
          clavePendiente: null,
          revisadoPorId: user.id,
          revisadoAt,
          observacionRevision: observacion,
          estudianteId: estudiante.id,
          matriculaId: matricula.id
        }
      });

      if (transition.count !== 1) {
        throw new ResolutionError("solicitud-no-disponible");
      }

      await tx.auditoria.create({
        data: {
          usuarioId: user.id,
          accion: "APROBAR_MATRICULA",
          tablaAfectada: "SolicitudMatricula",
          registroId: solicitud.id,
          detalle: JSON.stringify({
            dni: solicitud.dni,
            estudianteId: estudiante.id,
            matriculaId: matricula.id,
            grupoId: grupo.id,
            solicitadoPorId: solicitud.solicitadoPorId,
            estudianteExistente: Boolean(existingStudent)
          })
        }
      });

      return {
        decision,
        grupoId: grupo.id,
        cicloAcademicoId: grupo.cicloProgramaEstudio.cicloAcademicoId
      };
    });

  } catch (error) {
    if (error instanceof ResolutionError) {
      redirect(`/director/matriculas?error=${error.code}`);
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      redirect("/director/matriculas?error=conflicto-datos");
    }
    console.error("No se pudo resolver la solicitud de matricula", error);
    redirect("/director/matriculas?error=error-inesperado");
  }

  revalidatePath("/director/matriculas");
  revalidatePath("/director/dashboard");
  revalidatePath("/director/estudiantes");
  revalidatePath("/docente/dashboard");
  if (result.cicloAcademicoId) {
    revalidatePath(`/director/ciclos/${result.cicloAcademicoId}/estudiantes`);
  }
  if (result.grupoId) {
    revalidatePath(`/docente/grupos/${result.grupoId}/notas`);
    revalidatePath(`/docente/grupos/${result.grupoId}/matriculas`);
  }

  redirect(`/director/matriculas?ok=${result.decision === "APROBAR" ? "solicitud-aprobada" : "solicitud-rechazada"}`);
}
