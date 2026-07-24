CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE "ciclo_programa_grupo" (
    "id" TEXT NOT NULL,
    "ciclo_programa_estudio_id" TEXT NOT NULL,
    "numero_grupo" INTEGER NOT NULL,
    "numero_modulo" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ciclo_programa_grupo_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ciclo_programa_grupo_numero_grupo_check" CHECK ("numero_grupo" >= 1),
    CONSTRAINT "ciclo_programa_grupo_numero_modulo_check" CHECK ("numero_modulo" BETWEEN 1 AND 4)
);

CREATE UNIQUE INDEX "ciclo_programa_grupo_ciclo_programa_estudio_id_numero_grupo_key"
ON "ciclo_programa_grupo"("ciclo_programa_estudio_id", "numero_grupo");

CREATE INDEX "ciclo_programa_grupo_ciclo_programa_estudio_id_numero_modulo_idx"
ON "ciclo_programa_grupo"("ciclo_programa_estudio_id", "numero_modulo");

ALTER TABLE "ciclo_programa_grupo"
ADD CONSTRAINT "ciclo_programa_grupo_ciclo_programa_estudio_id_fkey"
FOREIGN KEY ("ciclo_programa_estudio_id") REFERENCES "ciclo_programa_estudio"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "ciclo_programa_grupo" ("id", "ciclo_programa_estudio_id", "numero_grupo", "numero_modulo")
SELECT
  gen_random_uuid()::text,
  cpe."id",
  gs."numero_grupo",
  1
FROM "ciclo_programa_estudio" AS cpe
CROSS JOIN LATERAL generate_series(1, GREATEST(cpe."cantidad_grupos", 1)) AS gs("numero_grupo");

ALTER TABLE "Estudiante"
ADD COLUMN "ciclo_programa_grupo_id" TEXT;

UPDATE "Estudiante" AS e
SET "ciclo_programa_grupo_id" = g."id"
FROM "ciclo_programa_grupo" AS g
WHERE e."ciclo_programa_estudio_id" = g."ciclo_programa_estudio_id"
  AND e."numero_grupo" = g."numero_grupo";

CREATE INDEX "Estudiante_ciclo_programa_grupo_id_idx"
ON "Estudiante"("ciclo_programa_grupo_id");

ALTER TABLE "Estudiante"
ADD CONSTRAINT "Estudiante_ciclo_programa_grupo_id_fkey"
FOREIGN KEY ("ciclo_programa_grupo_id") REFERENCES "ciclo_programa_grupo"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
