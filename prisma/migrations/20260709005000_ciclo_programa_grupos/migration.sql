ALTER TABLE "ciclo_programa_estudio"
ADD COLUMN "cantidad_grupos" INTEGER NOT NULL DEFAULT 1;

ALTER TABLE "ciclo_programa_estudio"
ADD CONSTRAINT "ciclo_programa_estudio_cantidad_grupos_check"
CHECK ("cantidad_grupos" >= 1);
