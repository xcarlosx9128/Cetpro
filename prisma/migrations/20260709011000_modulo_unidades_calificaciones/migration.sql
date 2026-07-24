CREATE TABLE "plan_estudio_modulo_unidad" (
    "id" TEXT NOT NULL,
    "plan_estudio_modulo_id" TEXT NOT NULL,
    "orden" INTEGER NOT NULL,
    "unidad_competencia" TEXT NOT NULL,
    "unidad_didactica" TEXT NOT NULL,
    "creditos" INTEGER NOT NULL,
    "horas" INTEGER NOT NULL,
    "capacidades" TEXT NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plan_estudio_modulo_unidad_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "plan_estudio_modulo_unidad_calificacion_base_check" CHECK ("creditos" > 0 AND "horas" > 0)
);

CREATE UNIQUE INDEX "plan_estudio_modulo_unidad_plan_estudio_modulo_id_orden_key"
ON "plan_estudio_modulo_unidad"("plan_estudio_modulo_id", "orden");

CREATE INDEX "plan_estudio_modulo_unidad_plan_estudio_modulo_id_idx"
ON "plan_estudio_modulo_unidad"("plan_estudio_modulo_id");

ALTER TABLE "plan_estudio_modulo_unidad"
ADD CONSTRAINT "plan_estudio_modulo_unidad_plan_estudio_modulo_id_fkey"
FOREIGN KEY ("plan_estudio_modulo_id") REFERENCES "plan_estudio_modulo"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "calificacion_modulo" (
    "id" TEXT NOT NULL,
    "estudianteId" TEXT NOT NULL,
    "ciclo_programa_grupo_id" TEXT NOT NULL,
    "plan_estudio_modulo_unidad_id" TEXT NOT NULL,
    "calificacion" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "calificacion_modulo_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "calificacion_modulo_calificacion_check" CHECK ("calificacion" IS NULL OR ("calificacion" BETWEEN 0 AND 20))
);

CREATE UNIQUE INDEX "calificacion_modulo_estudiante_grupo_unidad_key"
ON "calificacion_modulo"("estudianteId", "ciclo_programa_grupo_id", "plan_estudio_modulo_unidad_id");

CREATE INDEX "calificacion_modulo_ciclo_programa_grupo_id_idx"
ON "calificacion_modulo"("ciclo_programa_grupo_id");

CREATE INDEX "calificacion_modulo_plan_estudio_modulo_unidad_id_idx"
ON "calificacion_modulo"("plan_estudio_modulo_unidad_id");

ALTER TABLE "calificacion_modulo"
ADD CONSTRAINT "calificacion_modulo_estudianteId_fkey"
FOREIGN KEY ("estudianteId") REFERENCES "Estudiante"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "calificacion_modulo"
ADD CONSTRAINT "calificacion_modulo_ciclo_programa_grupo_id_fkey"
FOREIGN KEY ("ciclo_programa_grupo_id") REFERENCES "ciclo_programa_grupo"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "calificacion_modulo"
ADD CONSTRAINT "calificacion_modulo_plan_estudio_modulo_unidad_id_fkey"
FOREIGN KEY ("plan_estudio_modulo_unidad_id") REFERENCES "plan_estudio_modulo_unidad"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "plan_estudio_modulo_unidad" (
    "id",
    "plan_estudio_modulo_id",
    "orden",
    "unidad_competencia",
    "unidad_didactica",
    "creditos",
    "horas",
    "capacidades",
    "created_at",
    "updated_at"
)
VALUES
(
    'panaderia-m1-u1',
    'planmod-c0610-1-001-m1',
    1,
    'U.C.1. ACONDICIONAR LA MATERIA PRIMA E INSUMOS DE ACUERDO CON EL PLAN DE PRODUCCION ESPECIFICACIONES TECNICAS, PROCEDIMIENTOS DE LA EMPRESA Y NORMATIVA CORRESPONDIENTE.',
    'U.D. N° 1: ORGANIZACIÓN DEL ÁREA DE TRABAJO',
    2,
    48,
    'ORGANIZAR EL AREA DE TRABAJO DE ACUERDO CON LAS ESPECIFICACIONES TECNICAS Y NORMATIVA VIGENTE.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
),
(
    'panaderia-m1-u2',
    'planmod-c0610-1-001-m1',
    2,
    'U.C.1. ACONDICIONAR LA MATERIA PRIMA E INSUMOS DE ACUERDO CON EL PLAN DE PRODUCCION ESPECIFICACIONES TECNICAS, PROCEDIMIENTOS DE LA EMPRESA Y NORMATIVA CORRESPONDIENTE.',
    'U.D. N° 2: BIOTECNOLOGIA EN PRODUCTOS DE PANADERIA',
    2,
    48,
    'ELABORAR PRODUCTOS DE PANADERIA DE ACUERDO CON PROCEDIMIENTOS DE BIOTECNOLOGIA, PLAN DE PRODUCCION Y PROCEDIMIENTOS ESTABLECIDOS.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
),
(
    'panaderia-m1-u3',
    'planmod-c0610-1-001-m1',
    3,
    'U.C.1. ACONDICIONAR LA MATERIA PRIMA E INSUMOS DE ACUERDO CON EL PLAN DE PRODUCCION ESPECIFICACIONES TECNICAS, PROCEDIMIENTOS DE LA EMPRESA Y NORMATIVA CORRESPONDIENTE.',
    'U.D. N° 3: BIOTECNOLOGIA EN PRODUCTOS DE PASTELERIA',
    2,
    48,
    'ELABORAR PRODUCTOS DE PASTELERIA DE ACUERDO CON PROCEDIMIENTOS DE BIOTECNOLOGIA, PLAN DE PRODUCCION Y PROCEDIMIENTOS ESTABLECIDOS.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
),
(
    'panaderia-m1-u4',
    'planmod-c0610-1-001-m1',
    4,
    'U.C.1. ACONDICIONAR LA MATERIA PRIMA E INSUMOS DE ACUERDO CON EL PLAN DE PRODUCCION ESPECIFICACIONES TECNICAS, PROCEDIMIENTOS DE LA EMPRESA Y NORMATIVA CORRESPONDIENTE.',
    'U.D. N° 4: MEZCLADO EN PRODUCTOS DE PANADERIA',
    2,
    48,
    'ELABORAR PRODUCTOS DE PANADERIA DE ACUERDO CON PROCEDIMIENTOS DE MEZCLADO Y PLAN DE PRODUCCION.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
),
(
    'panaderia-m1-u5',
    'planmod-c0610-1-001-m1',
    5,
    'U.C.1. ACONDICIONAR LA MATERIA PRIMA E INSUMOS DE ACUERDO CON EL PLAN DE PRODUCCION ESPECIFICACIONES TECNICAS, PROCEDIMIENTOS DE LA EMPRESA Y NORMATIVA CORRESPONDIENTE.',
    'U.D. N° 5: MEZCLADO EN PRODUCTOS DE PASTELERIA',
    2,
    48,
    'ELABORAR PRODUCTOS DE PASTELERIA DE ACUERDO CON PROCEDIMIENTOS DE MEZCLADO Y PLAN DE PRODUCCION.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
),
(
    'panaderia-m1-u6',
    'planmod-c0610-1-001-m1',
    6,
    'U.C.1. ACONDICIONAR LA MATERIA PRIMA E INSUMOS DE ACUERDO CON EL PLAN DE PRODUCCION ESPECIFICACIONES TECNICAS, PROCEDIMIENTOS DE LA EMPRESA Y NORMATIVA CORRESPONDIENTE.',
    'U.D. N° 6: COMUNICACIÓN PARA EL DESARROLLO PERSONAL Y PROFESIONAL',
    2,
    32,
    'COMUNICAR CONCEPTOS, IDEAS, OPINIONES, SENTIMIENTOS Y HECHOS, EN FORMA ORAL, EN SITUACIONES RELACIONADAS EN SU ENTORNO PERSONAL Y PROFESIONAL.\nCOMUNICAR CONCEPTOS, IDEAS, OPINIONES, SENTIMIENTOS Y HECHOS, EN FORMA ESCRITA, EN SITUACIONES RELACIONADAS A SU ENTORNO SOCIAL, EDUCATIVO Y LABORAL.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
),
(
    'panaderia-m1-u7',
    'planmod-c0610-1-001-m1',
    7,
    'U.C.1. ACONDICIONAR LA MATERIA PRIMA E INSUMOS DE ACUERDO CON EL PLAN DE PRODUCCION ESPECIFICACIONES TECNICAS, PROCEDIMIENTOS DE LA EMPRESA Y NORMATIVA CORRESPONDIENTE.',
    'U.D. N° 7: APLICACIONES DE HERRAMIENTAS INFORMÁTICAS',
    2,
    32,
    'UTILIZAR APLICACIONES Y HERRAMIENTAS DE LAS TIC DE MANERA RESPONSABLE Y TECNICA. UTILIZA SOFTWARE EN LA REALIZACION DE TAREAS Y REQUERIMIENTOS VINCULADOS A SU PROGRAMA DE ESTUDIOS.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
),
(
    'panaderia-m1-u8',
    'planmod-c0610-1-001-m1',
    8,
    'U.C.1. ACONDICIONAR LA MATERIA PRIMA E INSUMOS DE ACUERDO CON EL PLAN DE PRODUCCION ESPECIFICACIONES TECNICAS, PROCEDIMIENTOS DE LA EMPRESA Y NORMATIVA CORRESPONDIENTE.',
    'Experiencias formativas en situaciones reales de trabajo.',
    6,
    192,
    'Experiencias formativas en situaciones reales de trabajo.',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT ("plan_estudio_modulo_id", "orden") DO UPDATE
SET
    "unidad_competencia" = EXCLUDED."unidad_competencia",
    "unidad_didactica" = EXCLUDED."unidad_didactica",
    "creditos" = EXCLUDED."creditos",
    "horas" = EXCLUDED."horas",
    "capacidades" = EXCLUDED."capacidades",
    "estado" = true,
    "updated_at" = CURRENT_TIMESTAMP;
