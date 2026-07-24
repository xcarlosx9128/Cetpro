import { EstadoDocumento, Prisma, TipoDocumento } from "@prisma/client";

type MatriculaDb = Pick<
  Prisma.TransactionClient,
  "estudianteMatricula" | "planEstudioModulo" | "documentoAcademico" | "calificacionModulo"
>;

const NOTA_MINIMA_APROBATORIA = 13;

export type MatriculaModuloError = "modulo-aprobado" | "modulo-matriculado";

export async function matriculaModuloError(
  db: MatriculaDb,
  estudianteId: string,
  codigoProgramaCnof: string,
  grupo: { id: string; numeroModulo: number }
): Promise<MatriculaModuloError | null> {
  const matriculaObjetivo = await db.estudianteMatricula.findUnique({
    where: {
      estudianteId_cicloProgramaGrupoId: {
        estudianteId,
        cicloProgramaGrupoId: grupo.id
      }
    },
    select: { estado: true }
  });
  if (matriculaObjetivo?.estado) return null;

  const modulo = await db.planEstudioModulo.findUnique({
    where: {
      codigoProgramaCnof_numeroModulo: {
        codigoProgramaCnof,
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
  if (!modulo || !modulo.unidades.length) return null;

  const [certificado, matriculas] = await Promise.all([
    db.documentoAcademico.findFirst({
      where: {
        estudianteId,
        tipo: TipoDocumento.CERTIFICADO,
        planEstudioModuloId: modulo.id,
        estado: { not: EstadoDocumento.ANULADO }
      },
      select: { id: true }
    }),
    db.estudianteMatricula.findMany({
      where: {
        estudianteId,
        cicloProgramaGrupo: {
          numeroModulo: grupo.numeroModulo,
          cicloProgramaEstudio: { codigoProgramaCnof }
        }
      },
      select: {
        cicloProgramaGrupoId: true,
        estado: true,
        cicloProgramaEstudio: {
          select: {
            cicloAcademico: { select: { fechaFin: true } }
          }
        }
      }
    })
  ]);
  if (certificado) return "modulo-aprobado";

  const grupoIds = [...new Set(matriculas.map((matricula) => matricula.cicloProgramaGrupoId))];
  if (grupoIds.length) {
    const calificaciones = await db.calificacionModulo.findMany({
      where: {
        estudianteId,
        cicloProgramaGrupoId: { in: grupoIds },
        planEstudioModuloUnidadId: { in: modulo.unidades.map((unidad) => unidad.id) },
        calificacion: { not: null }
      },
      select: {
        cicloProgramaGrupoId: true,
        planEstudioModuloUnidadId: true,
        calificacion: true
      }
    });
    const notasByGrupo = new Map<string, Map<string, number>>();
    for (const calificacion of calificaciones) {
      if (calificacion.calificacion === null) continue;
      const notas = notasByGrupo.get(calificacion.cicloProgramaGrupoId) ?? new Map<string, number>();
      notas.set(calificacion.planEstudioModuloUnidadId, calificacion.calificacion);
      notasByGrupo.set(calificacion.cicloProgramaGrupoId, notas);
    }
    const aprobado = grupoIds.some((grupoId) => {
      const notas = notasByGrupo.get(grupoId);
      return Boolean(
        notas && modulo.unidades.every((unidad) => (notas.get(unidad.id) ?? -1) >= NOTA_MINIMA_APROBATORIA)
      );
    });
    if (aprobado) return "modulo-aprobado";
  }

  const now = new Date();
  const tieneMatriculaVigente = matriculas.some((matricula) => (
    matricula.estado &&
    matricula.cicloProgramaGrupoId !== grupo.id &&
    matricula.cicloProgramaEstudio.cicloAcademico.fechaFin >= now
  ));
  return tieneMatriculaVigente ? "modulo-matriculado" : null;
}
