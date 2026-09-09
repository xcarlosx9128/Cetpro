"use client";

import { CheckCircle2, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

const messages: Record<string, string> = {
  "cetpro-guardado": "Datos del CETPRO guardados correctamente.",
  "profesor-creado": "Profesor creado correctamente.",
  "profesor-guardado": "Profesor guardado correctamente.",
  "profesor-estado": "Estado del profesor actualizado correctamente.",
  "ciclo-creado": "Ciclo academico creado correctamente.",
  "ciclo-guardado": "Ciclo academico guardado correctamente.",
  "estudiante-guardado": "Estudiante guardado correctamente.",
  "estudiante-importado": "Estudiantes importados correctamente.",
  "estudiante-estado": "Estado del estudiante actualizado correctamente.",
  "estudiante-retirado": "Estudiante retirado del curso correctamente.",
  "matricula-solicitada": "Solicitud de matricula enviada al director.",
  "matricula-aprobada": "Solicitud aprobada y estudiante matriculado correctamente.",
  "matricula-rechazada": "Solicitud de matricula rechazada.",
  "certificacion-creada": "Certificacion creada correctamente.",
  "certificacion-guardada": "Certificacion guardada correctamente.",
  "certificacion-estado": "Estado de la certificacion actualizado correctamente.",
  "notas-guardadas": "Notas guardadas correctamente.",
  "certificado-modular": "Certificado modular generado correctamente.",
  "certificado-modular-eliminado": "Certificado modular eliminado correctamente.",
  "titulo-generado": "Titulo generado correctamente.",
  "titulo-codigos": "Codigos del titulo guardados correctamente.",
  "foto-actualizada": "Foto del estudiante actualizada correctamente."
};

export function ActionFeedback() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const ok = searchParams.get("ok");
  const [visible, setVisible] = useState(Boolean(ok));
  const message = ok ? messages[ok] : null;

  useEffect(() => {
    setVisible(Boolean(ok));
    if (!ok) return;

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 4500);

    return () => window.clearTimeout(timer);
  }, [ok]);

  if (!ok || !message || !visible) return null;

  function close() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("ok");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    setVisible(false);
  }

  return (
    <div
      key={ok}
      className="motion-enter mb-5 flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/90 p-4 text-sm font-semibold text-emerald-800 shadow-card"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        </span>
        <p>{message}</p>
      </div>
      <button type="button" onClick={close} className="rounded-lg p-1.5 text-emerald-700 transition hover:bg-emerald-100" aria-label="Cerrar mensaje">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
