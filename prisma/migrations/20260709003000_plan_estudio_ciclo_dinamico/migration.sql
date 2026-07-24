ALTER TABLE "cnof_tabla_completa"
ADD COLUMN "codigo_base" TEXT GENERATED ALWAYS AS ("codigo_familia" || "division") STORED;

CREATE UNIQUE INDEX "cnof_tabla_completa_codigo_base_key" ON "cnof_tabla_completa"("codigo_base");

CREATE TABLE "nivel_formacion" (
    "id" INTEGER NOT NULL,
    "nombre" TEXT NOT NULL,

    CONSTRAINT "nivel_formacion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "nivel_formacion_nombre_key" ON "nivel_formacion"("nombre");

INSERT INTO "nivel_formacion" ("id", "nombre")
VALUES
  (1, 'Auxiliar Técnico'),
  (2, 'Técnico');

CREATE TABLE "plan_estudio" (
    "codigo_programa_cnof" TEXT GENERATED ALWAYS AS ("codigo_base" || '-' || "nivel_formacion"::TEXT || '-' || "correlativo_programa") STORED,
    "codigo_base" TEXT NOT NULL,
    "nivel_formacion" INTEGER NOT NULL,
    "correlativo_programa" TEXT NOT NULL,
    "nombre_programa" TEXT NOT NULL,
    "grupo_actividad" TEXT,
    "fuente_pagina" TEXT,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "plan_estudio_pkey" PRIMARY KEY ("codigo_programa_cnof"),
    CONSTRAINT "plan_estudio_correlativo_programa_check" CHECK ("correlativo_programa" ~ '^[0-9]{3}$')
);

CREATE UNIQUE INDEX "plan_estudio_codigo_base_nivel_formacion_correlativo_programa_key"
ON "plan_estudio"("codigo_base", "nivel_formacion", "correlativo_programa");

CREATE INDEX "plan_estudio_codigo_base_idx" ON "plan_estudio"("codigo_base");
CREATE INDEX "plan_estudio_nivel_formacion_idx" ON "plan_estudio"("nivel_formacion");

ALTER TABLE "plan_estudio"
ADD CONSTRAINT "plan_estudio_codigo_base_fkey"
FOREIGN KEY ("codigo_base") REFERENCES "cnof_tabla_completa"("codigo_base")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "plan_estudio"
ADD CONSTRAINT "plan_estudio_nivel_formacion_fkey"
FOREIGN KEY ("nivel_formacion") REFERENCES "nivel_formacion"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ciclo_academico" (
    "id" TEXT NOT NULL,
    "cetpro_id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "fecha_inicio" TIMESTAMP(3) NOT NULL,
    "fecha_fin" TIMESTAMP(3) NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ciclo_academico_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ciclo_academico_cetpro_id_nombre_key" ON "ciclo_academico"("cetpro_id", "nombre");
CREATE INDEX "ciclo_academico_cetpro_id_idx" ON "ciclo_academico"("cetpro_id");

ALTER TABLE "ciclo_academico"
ADD CONSTRAINT "ciclo_academico_cetpro_id_fkey"
FOREIGN KEY ("cetpro_id") REFERENCES "Cetpro"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ciclo_programa_estudio" (
    "id" TEXT NOT NULL,
    "ciclo_academico_id" TEXT NOT NULL,
    "codigo_programa_cnof" TEXT NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ciclo_programa_estudio_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ciclo_programa_estudio_ciclo_academico_id_codigo_programa_cnof_key"
ON "ciclo_programa_estudio"("ciclo_academico_id", "codigo_programa_cnof");

CREATE INDEX "ciclo_programa_estudio_codigo_programa_cnof_idx"
ON "ciclo_programa_estudio"("codigo_programa_cnof");

ALTER TABLE "ciclo_programa_estudio"
ADD CONSTRAINT "ciclo_programa_estudio_ciclo_academico_id_fkey"
FOREIGN KEY ("ciclo_academico_id") REFERENCES "ciclo_academico"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ciclo_programa_estudio"
ADD CONSTRAINT "ciclo_programa_estudio_codigo_programa_cnof_fkey"
FOREIGN KEY ("codigo_programa_cnof") REFERENCES "plan_estudio"("codigo_programa_cnof")
ON DELETE RESTRICT ON UPDATE CASCADE;
