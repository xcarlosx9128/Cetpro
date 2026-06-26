import { EstadoDocumento } from "@prisma/client";

import { activeLabel, estadoDocumentoLabels } from "@/lib/format";

const estadoClasses: Record<EstadoDocumento, string> = {
  BORRADOR: "bg-amber-50 text-amber-700 ring-amber-200",
  VALIDADO: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  OBSERVADO: "bg-orange-50 text-orange-700 ring-orange-200",
  ANULADO: "bg-red-50 text-red-700 ring-red-200"
};

export function StatusBadge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ring-1 ${active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-ink-100 text-ink-500 ring-ink-200"}`}>
      {activeLabel(active)}
    </span>
  );
}

export function DocumentStatusBadge({ estado }: { estado: EstadoDocumento }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ring-1 ${estadoClasses[estado]}`}>
      {estadoDocumentoLabels[estado]}
    </span>
  );
}
