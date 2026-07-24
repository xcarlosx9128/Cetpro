ALTER TABLE "ciclo_programa_grupo"
ADD COLUMN "docente_id" TEXT;

CREATE INDEX "ciclo_programa_grupo_docente_id_idx"
ON "ciclo_programa_grupo"("docente_id");

ALTER TABLE "ciclo_programa_grupo"
ADD CONSTRAINT "ciclo_programa_grupo_docente_id_fkey"
FOREIGN KEY ("docente_id") REFERENCES "Usuario"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
