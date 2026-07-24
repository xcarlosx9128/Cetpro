ALTER TABLE "Estudiante"
ADD COLUMN "codigo_programa_cnof" TEXT,
ADD COLUMN "ciclo_programa_estudio_id" TEXT;

UPDATE "Estudiante" AS e
SET "codigo_programa_cnof" = p."codigo_completo"
FROM "programa_estudio" AS p
WHERE e."programaEstudioId" = p."id";

UPDATE "Estudiante"
SET "codigo_programa_cnof" = (
    SELECT "codigo_programa_cnof"
    FROM "plan_estudio"
    ORDER BY "codigo_programa_cnof"
    LIMIT 1
)
WHERE "codigo_programa_cnof" IS NULL;

UPDATE "Estudiante" AS e
SET "codigo_programa_cnof" = (
    SELECT "codigo_programa_cnof"
    FROM "plan_estudio"
    ORDER BY "codigo_programa_cnof"
    LIMIT 1
)
WHERE e."codigo_programa_cnof" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM "plan_estudio" AS p
    WHERE p."codigo_programa_cnof" = e."codigo_programa_cnof"
  );

ALTER TABLE "Estudiante"
DROP CONSTRAINT IF EXISTS "Estudiante_programaEstudioId_fkey";

DROP INDEX IF EXISTS "Estudiante_programaEstudioId_idx";

ALTER TABLE "Estudiante"
DROP COLUMN "programaEstudioId",
ALTER COLUMN "codigo_programa_cnof" SET NOT NULL;

CREATE INDEX "Estudiante_codigo_programa_cnof_idx" ON "Estudiante"("codigo_programa_cnof");
CREATE INDEX "Estudiante_ciclo_programa_estudio_id_idx" ON "Estudiante"("ciclo_programa_estudio_id");

ALTER TABLE "Estudiante"
ADD CONSTRAINT "Estudiante_codigo_programa_cnof_fkey"
FOREIGN KEY ("codigo_programa_cnof") REFERENCES "plan_estudio"("codigo_programa_cnof")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Estudiante"
ADD CONSTRAINT "Estudiante_ciclo_programa_estudio_id_fkey"
FOREIGN KEY ("ciclo_programa_estudio_id") REFERENCES "ciclo_programa_estudio"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

DROP TABLE IF EXISTS "programa_estudio" CASCADE;
