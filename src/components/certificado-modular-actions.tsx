"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { CERTIFICADO_DELETE_WINDOW_MS } from "@/lib/certificados-modulares";
import { deleteCertificadoModular, generateCertificadoModular } from "@/server/actions/director";

export function GenerateCertificadoModularForm({
  estudianteId,
  grupoId,
  estudianteNombre
}: {
  estudianteId: string;
  grupoId: string;
  estudianteNombre: string;
}) {
  return (
    <form
      action={generateCertificadoModular}
      onSubmit={(event) => {
        const confirmed = window.confirm(
          `¿Confirmas que deseas generar el certificado modular de ${estudianteNombre}? Se creará como borrador.`
        );
        if (!confirmed) event.preventDefault();
      }}
    >
      <input type="hidden" name="estudianteId" value={estudianteId} />
      <input type="hidden" name="grupoId" value={grupoId} />
      <button className="btn-secondary" type="submit">
        Generar individual
      </button>
    </form>
  );
}

export function DeleteCertificadoModularButton({
  documentoId,
  createdAt,
  estudianteNombre
}: {
  documentoId: string;
  createdAt: string;
  estudianteNombre: string;
}) {
  const expiresAt = useMemo(
    () => new Date(createdAt).getTime() + CERTIFICADO_DELETE_WINDOW_MS,
    [createdAt]
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);

  useEffect(() => {
    function updateRemaining() {
      setRemainingSeconds(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    }

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  if (remainingSeconds === null || remainingSeconds <= 0) return null;

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = String(remainingSeconds % 60).padStart(2, "0");

  return (
    <form
      action={deleteCertificadoModular}
      onSubmit={(event) => {
        const confirmed = window.confirm(
          `¿Eliminar el certificado modular de ${estudianteNombre}? Esta acción no se puede deshacer.`
        );
        if (!confirmed) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={documentoId} />
      <button
        className="btn-danger"
        type="submit"
        title="Esta opción desaparece cinco minutos después de crear el certificado."
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        Eliminar {minutes}:{seconds}
      </button>
    </form>
  );
}
