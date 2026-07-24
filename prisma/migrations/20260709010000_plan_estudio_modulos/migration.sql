CREATE TABLE "plan_estudio_modulo" (
    "id" TEXT NOT NULL,
    "codigo_programa_cnof" TEXT NOT NULL,
    "numero_modulo" INTEGER NOT NULL,
    "nombre_modulo" TEXT NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plan_estudio_modulo_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "plan_estudio_modulo_numero_modulo_check" CHECK ("numero_modulo" BETWEEN 1 AND 4)
);

CREATE UNIQUE INDEX "plan_estudio_modulo_codigo_programa_cnof_numero_modulo_key"
ON "plan_estudio_modulo"("codigo_programa_cnof", "numero_modulo");

CREATE INDEX "plan_estudio_modulo_codigo_programa_cnof_idx"
ON "plan_estudio_modulo"("codigo_programa_cnof");

ALTER TABLE "plan_estudio_modulo"
ADD CONSTRAINT "plan_estudio_modulo_codigo_programa_cnof_fkey"
FOREIGN KEY ("codigo_programa_cnof") REFERENCES "plan_estudio"("codigo_programa_cnof")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "DocumentoAcademico"
ADD COLUMN "plan_estudio_modulo_id" TEXT,
ADD COLUMN "nombre_modulo" TEXT;

CREATE INDEX "DocumentoAcademico_plan_estudio_modulo_id_idx"
ON "DocumentoAcademico"("plan_estudio_modulo_id");

ALTER TABLE "DocumentoAcademico"
ADD CONSTRAINT "DocumentoAcademico_plan_estudio_modulo_id_fkey"
FOREIGN KEY ("plan_estudio_modulo_id") REFERENCES "plan_estudio_modulo"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "plan_estudio_modulo" (
    "id",
    "codigo_programa_cnof",
    "numero_modulo",
    "nombre_modulo",
    "created_at",
    "updated_at"
)
SELECT
    'planmod-c0610-1-001-m1',
    "codigo_programa_cnof",
    1,
    'ELABORACIÓN DE PRODUCTOS DE PANADERÍA Y PASTELERÍA APLICANDO BIOTECNOLOGIA',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "plan_estudio"
WHERE "codigo_programa_cnof" = 'C0610-1-001'
ON CONFLICT ("codigo_programa_cnof", "numero_modulo") DO UPDATE
SET
    "nombre_modulo" = EXCLUDED."nombre_modulo",
    "estado" = true,
    "updated_at" = CURRENT_TIMESTAMP;

UPDATE "DocumentoAcademico" documento
SET
    "plan_estudio_modulo_id" = modulo."id",
    "nombre_modulo" = modulo."nombre_modulo"
FROM "Estudiante" estudiante
JOIN "plan_estudio_modulo" modulo
    ON modulo."codigo_programa_cnof" = estudiante."codigo_programa_cnof"
WHERE documento."estudianteId" = estudiante."id"
  AND documento."modulo" = 'M' || modulo."numero_modulo"::TEXT
  AND documento."nombre_modulo" IS NULL;
