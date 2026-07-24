CREATE TABLE "cnof_tabla_completa" (
    "codigo_sector" TEXT NOT NULL,
    "sector_nombre" TEXT NOT NULL,
    "codigo_familia" TEXT NOT NULL,
    "familia_productiva" TEXT NOT NULL,
    "division" TEXT NOT NULL,
    "actividad_economica" TEXT NOT NULL,

    CONSTRAINT "cnof_tabla_completa_pkey" PRIMARY KEY ("codigo_sector", "codigo_familia", "division")
);

CREATE INDEX "cnof_tabla_completa_codigo_sector_idx" ON "cnof_tabla_completa"("codigo_sector");
CREATE INDEX "cnof_tabla_completa_codigo_familia_idx" ON "cnof_tabla_completa"("codigo_familia");
