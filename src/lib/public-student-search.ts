import { EstadoDocumento, Prisma } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export async function searchPublicStudents(dni: string) {
  try {
    const estudiantes = await prisma.estudiante.findMany({
      where: { dni, estado: true },
      select: {
        id: true,
        dni: true,
        nombres: true,
        apellidos: true,
        publicToken: true,
        cetpro: { select: { nombre: true, ugel: { select: { nombre: true } } } },
        planEstudio: {
          select: {
            codigoProgramaCnof: true,
            nombrePrograma: true,
            nivelFormacion: { select: { nombre: true } }
          }
        },
        documentos: {
          where: { estado: EstadoDocumento.VALIDADO },
          select: {
            id: true,
            tipo: true,
            numeroDocumento: true,
            nombrePrograma: true,
            modulo: true,
            nombreModulo: true,
            fechaEmision: true,
            cetpro: { select: { nombre: true } }
          },
          orderBy: { fechaEmision: "desc" }
        }
      },
      orderBy: [{ cetpro: { nombre: "asc" } }, { apellidos: "asc" }, { nombres: "asc" }],
      take: 20
    });

    return { status: "success" as const, estudiantes };
  } catch (error) {
    // Keep diagnostics in server logs without recording the searched DNI.
    console.error("No se pudo completar la búsqueda pública de estudiantes.", {
      name: error instanceof Error ? error.name : "UnknownError",
      code: error instanceof Prisma.PrismaClientKnownRequestError ? error.code : undefined
    });
    return { status: "unavailable" as const };
  }
}
