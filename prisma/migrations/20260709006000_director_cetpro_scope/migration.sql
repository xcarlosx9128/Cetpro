ALTER TABLE "Usuario"
ADD CONSTRAINT "usuario_director_docente_cetpro_required_check"
CHECK (
  "rol" NOT IN ('DIRECTOR', 'DOCENTE')
  OR "cetproId" IS NOT NULL
);

ALTER TABLE "Usuario"
ADD CONSTRAINT "usuario_especialista_ugel_required_check"
CHECK (
  "rol" <> 'ESPECIALISTA_UGEL'
  OR "ugelId" IS NOT NULL
);

CREATE UNIQUE INDEX "usuario_director_activo_cetpro_unico_idx"
ON "Usuario"("cetproId")
WHERE "rol" = 'DIRECTOR'
  AND "estado" = true
  AND "cetproId" IS NOT NULL;
