-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('ADMINISTRADOR', 'DIRECTOR', 'ESPECIALISTA_UGEL', 'ESPECIALISTA_DREL');

-- CreateEnum
CREATE TYPE "TipoDocumento" AS ENUM ('CERTIFICADO', 'TITULO_AUXILIAR_TECNICO', 'TITULO_TECNICO');

-- CreateEnum
CREATE TYPE "EstadoDocumento" AS ENUM ('BORRADOR', 'VALIDADO', 'OBSERVADO', 'ANULADO');

-- CreateTable
CREATE TABLE "Ugel" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "provincia" TEXT NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ugel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cetpro" (
    "id" TEXT NOT NULL,
    "ugelId" TEXT NOT NULL,
    "codigoModular" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "direccion" TEXT NOT NULL,
    "distrito" TEXT NOT NULL,
    "provincia" TEXT NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cetpro_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "cetproId" TEXT,
    "ugelId" TEXT,
    "dni" TEXT NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "correo" TEXT NOT NULL,
    "celular" TEXT,
    "passwordHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PeriodoAcademico" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "fechaInicio" TIMESTAMP(3) NOT NULL,
    "fechaFin" TIMESTAMP(3) NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PeriodoAcademico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProgramaEstudio" (
    "id" TEXT NOT NULL,
    "cetproId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nivel" TEXT NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProgramaEstudio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Estudiante" (
    "id" TEXT NOT NULL,
    "cetproId" TEXT NOT NULL,
    "programaEstudioId" TEXT NOT NULL,
    "dni" TEXT NOT NULL,
    "nombres" TEXT NOT NULL,
    "apellidos" TEXT NOT NULL,
    "fechaNacimiento" TIMESTAMP(3),
    "publicToken" TEXT NOT NULL,
    "estado" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Estudiante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentoAcademico" (
    "id" TEXT NOT NULL,
    "estudianteId" TEXT NOT NULL,
    "cetproId" TEXT NOT NULL,
    "periodoAcademicoId" TEXT NOT NULL,
    "tipo" "TipoDocumento" NOT NULL,
    "numeroDocumento" TEXT NOT NULL,
    "nombrePrograma" TEXT NOT NULL,
    "fechaEmision" TIMESTAMP(3) NOT NULL,
    "archivoUrl" TEXT,
    "qrUrl" TEXT,
    "estado" "EstadoDocumento" NOT NULL DEFAULT 'BORRADOR',
    "observacion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentoAcademico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Auditoria" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "accion" TEXT NOT NULL,
    "tablaAfectada" TEXT NOT NULL,
    "registroId" TEXT NOT NULL,
    "detalle" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Auditoria_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Cetpro_codigoModular_key" ON "Cetpro"("codigoModular");

-- CreateIndex
CREATE INDEX "Cetpro_ugelId_idx" ON "Cetpro"("ugelId");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_dni_key" ON "Usuario"("dni");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_correo_key" ON "Usuario"("correo");

-- CreateIndex
CREATE INDEX "Usuario_cetproId_idx" ON "Usuario"("cetproId");

-- CreateIndex
CREATE INDEX "Usuario_ugelId_idx" ON "Usuario"("ugelId");

-- CreateIndex
CREATE INDEX "Usuario_rol_idx" ON "Usuario"("rol");

-- CreateIndex
CREATE INDEX "ProgramaEstudio_cetproId_idx" ON "ProgramaEstudio"("cetproId");

-- CreateIndex
CREATE UNIQUE INDEX "ProgramaEstudio_cetproId_nombre_key" ON "ProgramaEstudio"("cetproId", "nombre");

-- CreateIndex
CREATE UNIQUE INDEX "Estudiante_publicToken_key" ON "Estudiante"("publicToken");

-- CreateIndex
CREATE INDEX "Estudiante_cetproId_idx" ON "Estudiante"("cetproId");

-- CreateIndex
CREATE INDEX "Estudiante_programaEstudioId_idx" ON "Estudiante"("programaEstudioId");

-- CreateIndex
CREATE INDEX "Estudiante_dni_idx" ON "Estudiante"("dni");

-- CreateIndex
CREATE UNIQUE INDEX "Estudiante_cetproId_dni_key" ON "Estudiante"("cetproId", "dni");

-- CreateIndex
CREATE INDEX "DocumentoAcademico_estudianteId_idx" ON "DocumentoAcademico"("estudianteId");

-- CreateIndex
CREATE INDEX "DocumentoAcademico_cetproId_idx" ON "DocumentoAcademico"("cetproId");

-- CreateIndex
CREATE INDEX "DocumentoAcademico_periodoAcademicoId_idx" ON "DocumentoAcademico"("periodoAcademicoId");

-- CreateIndex
CREATE INDEX "DocumentoAcademico_tipo_idx" ON "DocumentoAcademico"("tipo");

-- CreateIndex
CREATE INDEX "DocumentoAcademico_estado_idx" ON "DocumentoAcademico"("estado");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentoAcademico_cetproId_numeroDocumento_key" ON "DocumentoAcademico"("cetproId", "numeroDocumento");

-- CreateIndex
CREATE INDEX "Auditoria_usuarioId_idx" ON "Auditoria"("usuarioId");

-- CreateIndex
CREATE INDEX "Auditoria_tablaAfectada_idx" ON "Auditoria"("tablaAfectada");

-- CreateIndex
CREATE INDEX "Auditoria_createdAt_idx" ON "Auditoria"("createdAt");

-- AddForeignKey
ALTER TABLE "Cetpro" ADD CONSTRAINT "Cetpro_ugelId_fkey" FOREIGN KEY ("ugelId") REFERENCES "Ugel"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_cetproId_fkey" FOREIGN KEY ("cetproId") REFERENCES "Cetpro"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_ugelId_fkey" FOREIGN KEY ("ugelId") REFERENCES "Ugel"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProgramaEstudio" ADD CONSTRAINT "ProgramaEstudio_cetproId_fkey" FOREIGN KEY ("cetproId") REFERENCES "Cetpro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Estudiante" ADD CONSTRAINT "Estudiante_cetproId_fkey" FOREIGN KEY ("cetproId") REFERENCES "Cetpro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Estudiante" ADD CONSTRAINT "Estudiante_programaEstudioId_fkey" FOREIGN KEY ("programaEstudioId") REFERENCES "ProgramaEstudio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentoAcademico" ADD CONSTRAINT "DocumentoAcademico_estudianteId_fkey" FOREIGN KEY ("estudianteId") REFERENCES "Estudiante"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentoAcademico" ADD CONSTRAINT "DocumentoAcademico_cetproId_fkey" FOREIGN KEY ("cetproId") REFERENCES "Cetpro"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentoAcademico" ADD CONSTRAINT "DocumentoAcademico_periodoAcademicoId_fkey" FOREIGN KEY ("periodoAcademicoId") REFERENCES "PeriodoAcademico"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Auditoria" ADD CONSTRAINT "Auditoria_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
