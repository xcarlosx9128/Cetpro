CREATE TABLE "estudiante_matricula" (
    "id" TEXT NOT NULL,
    "estudiante_id" TEXT NOT NULL,
    "ciclo_programa_estudio_id" TEXT NOT NULL,
    "ciclo_programa_grupo_id" TEXT NOT NULL,
    "numero_grupo" INTEGER NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "estudiante_matricula_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "estudiante_matricula_estudiante_id_ciclo_programa_grupo_id_key"
ON "estudiante_matricula"("estudiante_id", "ciclo_programa_grupo_id");

CREATE INDEX "estudiante_matricula_estudiante_id_idx"
ON "estudiante_matricula"("estudiante_id");

CREATE INDEX "estudiante_matricula_ciclo_programa_estudio_id_idx"
ON "estudiante_matricula"("ciclo_programa_estudio_id");

CREATE INDEX "estudiante_matricula_ciclo_programa_grupo_id_idx"
ON "estudiante_matricula"("ciclo_programa_grupo_id");

CREATE INDEX "estudiante_matricula_estado_idx"
ON "estudiante_matricula"("estado");

ALTER TABLE "estudiante_matricula"
ADD CONSTRAINT "estudiante_matricula_estudiante_id_fkey"
FOREIGN KEY ("estudiante_id") REFERENCES "Estudiante"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "estudiante_matricula"
ADD CONSTRAINT "estudiante_matricula_ciclo_programa_estudio_id_fkey"
FOREIGN KEY ("ciclo_programa_estudio_id") REFERENCES "ciclo_programa_estudio"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "estudiante_matricula"
ADD CONSTRAINT "estudiante_matricula_ciclo_programa_grupo_id_fkey"
FOREIGN KEY ("ciclo_programa_grupo_id") REFERENCES "ciclo_programa_grupo"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "estudiante_matricula" (
    "id",
    "estudiante_id",
    "ciclo_programa_estudio_id",
    "ciclo_programa_grupo_id",
    "numero_grupo",
    "estado",
    "created_at",
    "updated_at"
)
SELECT
    'mat-' || estudiante."id" || '-' || estudiante."ciclo_programa_grupo_id",
    estudiante."id",
    estudiante."ciclo_programa_estudio_id",
    estudiante."ciclo_programa_grupo_id",
    estudiante."numero_grupo",
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "Estudiante" estudiante
WHERE estudiante."ciclo_programa_estudio_id" IS NOT NULL
  AND estudiante."ciclo_programa_grupo_id" IS NOT NULL
ON CONFLICT ("estudiante_id", "ciclo_programa_grupo_id") DO UPDATE
SET
    "ciclo_programa_estudio_id" = EXCLUDED."ciclo_programa_estudio_id",
    "numero_grupo" = EXCLUDED."numero_grupo",
    "estado" = true,
    "updated_at" = CURRENT_TIMESTAMP;
