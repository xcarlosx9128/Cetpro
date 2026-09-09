"use client";

import { CalendarPlus2, LoaderCircle, Save, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

import {
  CicloPlanSelector,
  type CicloDocenteOption,
  type CicloPlanOption
} from "@/components/ciclo-plan-selector";
import { createCicloAcademico } from "@/server/actions/director";

function CreateButton() {
  const { pending } = useFormStatus();

  return (
    <button className="btn-primary" type="submit" disabled={pending}>
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
      {pending ? "Creando ciclo..." : "Crear ciclo"}
    </button>
  );
}

export function CicloCreateModal({
  planes,
  docentes
}: {
  planes: CicloPlanOption[];
  docentes: CicloDocenteOption[];
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <>
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        <CalendarPlus2 className="h-4 w-4" aria-hidden="true" />
        Nuevo ciclo
      </button>

      {open ? (
        <div
          className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-ink-950/65 p-2 backdrop-blur-sm sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="crear-ciclo-title"
            aria-describedby="crear-ciclo-description"
            className="modal-panel flex max-h-[calc(100vh-1rem)] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[calc(100vh-2rem)]"
          >
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-ink-200 bg-white px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="icon-tile hidden sm:inline-flex">
                  <CalendarPlus2 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="eyebrow">Configuración académica</p>
                  <h2 id="crear-ciclo-title" className="mt-1 text-xl font-bold tracking-tight text-ink-900 sm:text-2xl">
                    Crear ciclo académico
                  </h2>
                  <p id="crear-ciclo-description" className="mt-1 text-sm leading-5 text-ink-500">
                    Define las fechas, cursos, grupos y profesores del nuevo ciclo.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="shrink-0 rounded-lg p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
                onClick={() => setOpen(false)}
                aria-label="Cerrar modal"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>

            <form action={createCicloAcademico} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto bg-ink-50/50 p-4 sm:p-6">
                <section className="surface p-4 sm:p-5">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div>
                      <label className="label" htmlFor="nuevo-ciclo-nombre">Nombre del ciclo</label>
                      <input
                        id="nuevo-ciclo-nombre"
                        name="nombre"
                        className="input mt-1.5"
                        placeholder="2026-I"
                        autoFocus
                        required
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor="nuevo-ciclo-inicio">Fecha de inicio</label>
                      <input id="nuevo-ciclo-inicio" name="fechaInicio" type="date" className="input mt-1.5" required />
                    </div>
                    <div>
                      <label className="label" htmlFor="nuevo-ciclo-fin">Fecha de fin</label>
                      <input id="nuevo-ciclo-fin" name="fechaFin" type="date" className="input mt-1.5" required />
                    </div>
                  </div>
                </section>

                <CicloPlanSelector planes={planes} docentes={docentes} />
              </div>

              <footer className="flex shrink-0 flex-col-reverse gap-2 border-t border-ink-200 bg-white px-4 py-3 sm:flex-row sm:justify-end sm:px-6 sm:py-4">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
                  Cancelar
                </button>
                <CreateButton />
              </footer>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
