"use client";

import { KeyRound, LoaderCircle, Save, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

import { saveTituloCodes } from "@/server/actions/director";

type Props = {
  documentoId: string;
  numeroDocumento: string;
  codigoRegistroUgel?: string | null;
  codigoResolucionRgr?: string | null;
};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
      {pending ? "Guardando..." : "Guardar codigos"}
    </button>
  );
}

export function TituloCodesButton({
  documentoId,
  numeroDocumento,
  codigoRegistroUgel,
  codigoResolucionRgr
}: Props) {
  const [open, setOpen] = useState(false);
  const complete = Boolean(codigoRegistroUgel && codigoResolucionRgr);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <>
      <button type="button" className={complete ? "btn-secondary" : "btn-primary"} onClick={() => setOpen(true)}>
        <KeyRound className="h-4 w-4" />
        Codigos
      </button>

      {open ? (
        <div
          className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-ink-900/60 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`titulo-codes-${documentoId}`}
            className="modal-panel max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-ink-100 bg-brand-50/60 p-5">
              <div>
                <h2 id={`titulo-codes-${documentoId}`} className="text-lg font-bold text-ink-900">Codigos del titulo</h2>
                <p className="mt-1 font-mono text-xs text-ink-500">{numeroDocumento}</p>
              </div>
              <button type="button" className="rounded-md p-2 text-ink-500 hover:bg-white" onClick={() => setOpen(false)} aria-label="Cerrar">
                <X className="h-5 w-5" />
              </button>
            </header>

            <form action={saveTituloCodes} className="space-y-5 p-5">
              <input type="hidden" name="id" value={documentoId} />
              <div>
                <label className="label" htmlFor={`ugel-${documentoId}`}>Codigo de Registro UGEL</label>
                <div className="mt-1 flex overflow-hidden rounded-lg border border-ink-200 bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
                  <span className="border-r border-ink-200 bg-ink-50 px-3 py-2 text-sm font-semibold text-ink-500">N°</span>
                  <input
                    id={`ugel-${documentoId}`}
                    name="codigoRegistroUgel"
                    defaultValue={codigoRegistroUgel ?? ""}
                    className="min-w-0 flex-1 px-3 py-2 font-mono text-sm outline-none"
                    placeholder="000363-AT-GREL"
                    maxLength={120}
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor={`rgr-${documentoId}`}>Codigo de Resolucion Regional</label>
                <div className="mt-1 flex overflow-hidden rounded-lg border border-ink-200 bg-white focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100">
                  <span className="border-r border-ink-200 bg-ink-50 px-3 py-2 text-sm font-semibold text-ink-500">RGR N°</span>
                  <input
                    id={`rgr-${documentoId}`}
                    name="codigoResolucionRgr"
                    defaultValue={codigoResolucionRgr ?? ""}
                    className="min-w-0 flex-1 px-3 py-2 font-mono text-sm outline-none"
                    placeholder="003652-2024-GRL-GGR-GREL-G"
                    maxLength={160}
                    required
                  />
                </div>
              </div>

              <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-700 ring-1 ring-blue-100">
                Ambos codigos se colocaran automaticamente en el archivo DOCX del titulo.
              </p>

              <div className="flex justify-end gap-2 border-t border-ink-100 pt-4">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancelar</button>
                <SubmitButton />
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
