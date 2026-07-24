import { EstadoDocumento } from "@prisma/client";

import { activeLabel, estadoDocumentoLabels } from "@/lib/format";

const estadoClasses: Record<EstadoDocumento, string> = {
  BORRADOR: "bg-amber-50 text-amber-700 ring-amber-200",
  VALIDADO: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  OBSERVADO: "bg-orange-50 text-orange-700 ring-orange-200",
  ANULADO: "bg-red-50 text-red-700 ring-red-200"
};

const estadoDotClasses: Record<EstadoDocumento, string> = {
  BORRADOR: "bg-amber-500",
  VALIDADO: "bg-emerald-500",
  OBSERVADO: "bg-orange-500",
  ANULADO: "bg-red-500"
};

export function StatusBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-ink-100 text-ink-600 ring-ink-200"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-ink-400"}`} aria-hidden="true" />
      {activeLabel(active)}
    </span>
  );
}

export function DocumentStatusBadge({ estado }: { estado: EstadoDocumento }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${estadoClasses[estado]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${estadoDotClasses[estado]}`} aria-hidden="true" />
      {estadoDocumentoLabels[estado]}
    </span>
  );
}
