CREATE TYPE "EstadoSolicitudMatricula" AS ENUM (
    'PENDIENTE',
    'APROBADA',
    'RECHAZADA'
);

CREATE TABLE "solicitud_matricula" (
    "id" TEXT NOT NULL,
    "cetpro_id" TEXT NOT NULL,
    "ciclo_programa_grupo_id" TEXT,
    "solicitado_por_id" TEXT NOT NULL,
    "revisado_por_id" TEXT,
    "estudiante_id" TEXT,
    "matricula_id" TEXT,
    "dni" VARCHAR(8) NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "fecha_nacimiento" TIMESTAMP(3),
    "codigo_programa_cnof" TEXT NOT NULL,
    "numero_grupo" INTEGER NOT NULL,
    "numero_modulo" INTEGER NOT NULL,
    "observacion_docente" TEXT,
    "observacion_revision" TEXT,
    "estado" "EstadoSolicitudMatricula" NOT NULL DEFAULT 'PENDIENTE',
    "clave_pendiente" TEXT,
    "revisado_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "solicitud_matricula_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "solicitud_matricula_dni_check"
        CHECK ("dni" ~ '^[0-9]{8}$'),
    CONSTRAINT "solicitud_matricula_numero_grupo_check"
        CHECK ("numero_grupo" >= 1),
    CONSTRAINT "solicitud_matricula_numero_modulo_check"
        CHECK ("numero_modulo" BETWEEN 1 AND 4),
    CONSTRAINT "solicitud_matricula_estado_check"
        CHECK (
            (
                "estado" = 'PENDIENTE'
                AND "revisado_por_id" IS NULL
                AND "revisado_at" IS NULL
                AND "estudiante_id" IS NULL
                AND "matricula_id" IS NULL
                AND "clave_pendiente" IS NOT NULL
            )
            OR (
                "estado" = 'APROBADA'
                AND "revisado_por_id" IS NOT NULL
                AND "revisado_at" IS NOT NULL
                AND "estudiante_id" IS NOT NULL
                AND "matricula_id" IS NOT NULL
                AND "clave_pendiente" IS NULL
            )
            OR (
                "estado" = 'RECHAZADA'
                AND "revisado_por_id" IS NOT NULL
                AND "revisado_at" IS NOT NULL
                AND "estudiante_id" IS NULL
                AND "matricula_id" IS NULL
                AND "clave_pendiente" IS NULL
                AND BTRIM(COALESCE("observacion_revision", '')) <> ''
            )
        )
);

CREATE UNIQUE INDEX "solicitud_matricula_clave_pendiente_key"
ON "solicitud_matricula"("clave_pendiente");

CREATE INDEX "solicitud_matricula_cetpro_id_estado_created_at_idx"
ON "solicitud_matricula"("cetpro_id", "estado", "created_at");

CREATE INDEX "solicitud_matricula_solicitado_por_id_estado_idx"
ON "solicitud_matricula"("solicitado_por_id", "estado");

CREATE INDEX "solicitud_matricula_ciclo_programa_grupo_id_estado_idx"
ON "solicitud_matricula"("ciclo_programa_grupo_id", "estado");

CREATE INDEX "solicitud_matricula_dni_idx"
ON "solicitud_matricula"("dni");

CREATE INDEX "solicitud_matricula_estudiante_id_idx"
ON "solicitud_matricula"("estudiante_id");

CREATE INDEX "solicitud_matricula_matricula_id_idx"
ON "solicitud_matricula"("matricula_id");

ALTER TABLE "solicitud_matricula"
ADD CONSTRAINT "solicitud_matricula_cetpro_id_fkey"
FOREIGN KEY ("cetpro_id") REFERENCES "Cetpro"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "solicitud_matricula"
ADD CONSTRAINT "solicitud_matricula_ciclo_programa_grupo_id_fkey"
FOREIGN KEY ("ciclo_programa_grupo_id") REFERENCES "ciclo_programa_grupo"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "solicitud_matricula"
ADD CONSTRAINT "solicitud_matricula_solicitado_por_id_fkey"
FOREIGN KEY ("solicitado_por_id") REFERENCES "Usuario"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "solicitud_matricula"
ADD CONSTRAINT "solicitud_matricula_revisado_por_id_fkey"
FOREIGN KEY ("revisado_por_id") REFERENCES "Usuario"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "solicitud_matricula"
ADD CONSTRAINT "solicitud_matricula_estudiante_id_fkey"
FOREIGN KEY ("estudiante_id") REFERENCES "Estudiante"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "solicitud_matricula"
ADD CONSTRAINT "solicitud_matricula_matricula_id_fkey"
FOREIGN KEY ("matricula_id") REFERENCES "estudiante_matricula"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
