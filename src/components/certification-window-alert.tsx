import { BellRing, CalendarClock } from "lucide-react";
import Link from "next/link";

import { formatDate } from "@/lib/format";
import { certificationWindow } from "@/lib/periodos";

type PeriodoActivo = {
  id: string;
  nombre: string;
  fechaFin: Date;
  diasRegistroCertificaciones: number;
};

export function CertificationWindowAlert({
  periodos,
  showAction = true
}: {
  periodos: PeriodoActivo[];
  showAction?: boolean;
}) {
  if (!periodos.length) {
    return (
      <div className="rounded-xl border border-ink-200 bg-white p-4 text-sm text-ink-500 shadow-card sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-ink-500">
            <CalendarClock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold text-ink-900">No hay periodo activo para ingreso de certificaciones</p>
            <p className="mt-1 leading-6">Cuando termine un periodo academico, se habilitara el plazo configurado por el administrador.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/90 p-4 text-sm text-emerald-800 shadow-card sm:p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <BellRing className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-semibold">Periodo de ingreso de certificaciones activo</p>
            <div className="mt-1 space-y-1 leading-6">
              {periodos.map((periodo) => {
                const window = certificationWindow(periodo);
                return (
                  <p key={periodo.id}>
                    {periodo.nombre}: hasta el {formatDate(window.fin)}.
                  </p>
                );
              })}
            </div>
          </div>
        </div>
        {showAction ? (
          <Link href="/director/documentos/nuevo" className="btn-primary shrink-0">
            Subir certificaciones
          </Link>
        ) : null}
      </div>
    </div>
  );
}
