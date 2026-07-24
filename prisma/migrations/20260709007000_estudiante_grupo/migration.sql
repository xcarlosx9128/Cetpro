ALTER TABLE "Estudiante"
ADD COLUMN "numero_grupo" INTEGER NOT NULL DEFAULT 1;

ALTER TABLE "Estudiante"
ADD CONSTRAINT "Estudiante_numero_grupo_check"
CHECK ("numero_grupo" >= 1);

CREATE INDEX "Estudiante_ciclo_programa_estudio_id_numero_grupo_idx"
ON "Estudiante"("ciclo_programa_estudio_id", "numero_grupo");
