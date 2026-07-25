UPDATE "DocumentoAcademico"
SET "estado" = 'VALIDADO'
WHERE "tipo" = 'CERTIFICADO'
  AND "plan_estudio_modulo_id" IS NOT NULL
  AND "estado" = 'BORRADOR';
