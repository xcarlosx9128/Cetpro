-- Reestructura de programas de estudio para codigos CNOF.
DROP INDEX IF EXISTS "ProgramaEstudio_cetproId_nombre_key";
DROP INDEX IF EXISTS "ProgramaEstudio_cetproId_idx";

ALTER TABLE "ProgramaEstudio" RENAME TO "programa_estudio";
ALTER TABLE "programa_estudio" RENAME COLUMN "cetproId" TO "cetpro_id";
ALTER TABLE "programa_estudio" RENAME COLUMN "createdAt" TO "created_at";
ALTER TABLE "programa_estudio" RENAME COLUMN "updatedAt" TO "updated_at";

ALTER TABLE "programa_estudio"
ADD COLUMN "codigo_completo" TEXT,
ADD COLUMN "codigo_base" TEXT,
ADD COLUMN "nivel_formacion" INTEGER,
ADD COLUMN "nombre_nivel" TEXT,
ADD COLUMN "correlativo_programa" TEXT,
ADD COLUMN "descripcion" TEXT;

WITH ranked AS (
  SELECT
    "id",
    CASE
      WHEN lower("nivel") LIKE '%auxiliar%' THEN 1
      ELSE 2
    END AS "nivel_formacion_calculado",
    row_number() OVER (
      PARTITION BY CASE WHEN lower("nivel") LIKE '%auxiliar%' THEN 1 ELSE 2 END
      ORDER BY "created_at", "id"
    ) AS "correlativo"
  FROM "programa_estudio"
)
UPDATE "programa_estudio" AS p
SET
  "codigo_base" = 'C0000',
  "nivel_formacion" = ranked."nivel_formacion_calculado",
  "nombre_nivel" = CASE
    WHEN ranked."nivel_formacion_calculado" = 1 THEN 'Auxiliar Técnico'
    ELSE 'Técnico'
  END,
  "correlativo_programa" = lpad(ranked."correlativo"::text, 3, '0'),
  "codigo_completo" = CONCAT(
    'C0000-',
    ranked."nivel_formacion_calculado",
    '-',
    lpad(ranked."correlativo"::text, 3, '0')
  )
FROM ranked
WHERE p."id" = ranked."id";

ALTER TABLE "programa_estudio"
ALTER COLUMN "codigo_completo" SET NOT NULL,
ALTER COLUMN "codigo_base" SET NOT NULL,
ALTER COLUMN "nivel_formacion" SET NOT NULL,
ALTER COLUMN "nombre_nivel" SET NOT NULL,
ALTER COLUMN "correlativo_programa" SET NOT NULL;

ALTER TABLE "programa_estudio" DROP COLUMN "nivel";

ALTER TABLE "programa_estudio"
ADD CONSTRAINT "programa_estudio_nivel_formacion_check"
CHECK ("nivel_formacion" IN (1, 2));

ALTER TABLE "programa_estudio"
ADD CONSTRAINT "programa_estudio_nombre_nivel_check"
CHECK (
  ("nivel_formacion" = 1 AND "nombre_nivel" = 'Auxiliar Técnico')
  OR ("nivel_formacion" = 2 AND "nombre_nivel" = 'Técnico')
);

ALTER TABLE "DocumentoAcademico"
ADD COLUMN "modulo" TEXT;

ALTER TABLE "programa_estudio" RENAME CONSTRAINT "ProgramaEstudio_pkey" TO "programa_estudio_pkey";
ALTER TABLE "programa_estudio" RENAME CONSTRAINT "ProgramaEstudio_cetproId_fkey" TO "programa_estudio_cetpro_id_fkey";

CREATE UNIQUE INDEX "programa_estudio_codigo_completo_key" ON "programa_estudio"("codigo_completo");
CREATE INDEX "programa_estudio_cetpro_id_idx" ON "programa_estudio"("cetpro_id");
CREATE INDEX "programa_estudio_codigo_base_nivel_formacion_idx" ON "programa_estudio"("codigo_base", "nivel_formacion");
CREATE UNIQUE INDEX "programa_estudio_cetpro_id_nombre_key" ON "programa_estudio"("cetpro_id", "nombre");
