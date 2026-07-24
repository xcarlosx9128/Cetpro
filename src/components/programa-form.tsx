"use client";

import { Save } from "lucide-react";
import { useMemo, useState } from "react";

import { tryParseCodigoCnof } from "@/lib/cnof";

type ProgramaDefaults = {
  id?: string;
  codigoCompleto?: string;
  nombre?: string;
  descripcion?: string | null;
};

export function ProgramaForm({
  action,
  defaults,
  submitLabel = "Guardar",
  compact = false
}: {
  action: (formData: FormData) => void | Promise<void>;
  defaults?: ProgramaDefaults;
  submitLabel?: string;
  compact?: boolean;
}) {
  const [codigoCompleto, setCodigoCompleto] = useState(defaults?.codigoCompleto ?? "");
  const parsed = useMemo(() => tryParseCodigoCnof(codigoCompleto), [codigoCompleto]);

  return (
    <form action={action} className={compact ? "mt-3 grid gap-2" : "grid gap-3 md:grid-cols-2"}>
      {defaults?.id ? <input type="hidden" name="id" value={defaults.id} /> : null}
      <div>
        <label className="label">Codigo completo CNOF</label>
        <input
          name="codigoCompleto"
          value={codigoCompleto}
          onChange={(event) => setCodigoCompleto(event.target.value)}
          className="input mt-1"
          placeholder="C0610-1-001"
          required
        />
      </div>
      <div>
        <label className="label">Nombre del programa</label>
        <input name="nombre" defaultValue={defaults?.nombre ?? ""} className="input mt-1" required />
      </div>
      <div className={compact ? "" : "md:col-span-2"}>
        <label className="label">Descripcion</label>
        <textarea name="descripcion" defaultValue={defaults?.descripcion ?? ""} className="input mt-1 min-h-20" />
      </div>
      <div className={compact ? "grid gap-2 rounded-lg border border-ink-100 bg-ink-50 p-3 text-sm" : "grid gap-3 rounded-lg border border-ink-100 bg-ink-50 p-3.5 text-sm md:col-span-2 md:grid-cols-3"}>
        <p>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-500">Codigo base</span>
          <span className="font-semibold text-ink-900">{parsed?.codigoBase ?? "-"}</span>
        </p>
        <p>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-500">Nivel de formacion</span>
          <span className="font-semibold text-ink-900">{parsed?.nombreNivel ?? "-"}</span>
        </p>
        <p>
          <span className="block text-xs font-bold uppercase tracking-wider text-ink-500">Correlativo</span>
          <span className="font-semibold text-ink-900">{parsed?.correlativoPrograma ?? "-"}</span>
        </p>
      </div>
      <button className={compact ? "btn-secondary justify-start" : "btn-primary md:col-span-2"} type="submit">
        <Save className="h-4 w-4" />
        {submitLabel}
      </button>
    </form>
  );
}
