"use client";

import { Archive, ChevronLeft, ChevronRight, LoaderCircle, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export type CertificadoBatchItem = {
  key: string;
  estudianteId: string;
  grupoId: string;
  estudiante: string;
  dni: string;
  cicloId: string;
  ciclo: string;
  programa: string;
  modulo: string;
  generado: boolean;
};

type Props = {
  items: CertificadoBatchItem[];
};

const MAX_SELECTION = 100;

function downloadName(header: string | null) {
  const match = header?.match(/filename="?([^";]+)"?/i);
  return match?.[1] ?? "certificados_modulares_bloque.zip";
}

function normalized(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function uniqueOptions(values: string[]) {
  return [...new Set(values)].sort((left, right) => left.localeCompare(right, "es"));
}

export function CertificadoBatchBuilder({ items }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [cicloId, setCicloId] = useState("");
  const [programa, setPrograma] = useState("");
  const [modulo, setModulo] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [version, setVersion] = useState<"clasica" | "moderna">("moderna");
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [loading, open]);

  const ciclos = useMemo(() => {
    const options = new Map<string, string>();
    for (const item of items) options.set(item.cicloId, item.ciclo);
    return Array.from(options, ([id, nombre]) => ({ id, nombre }));
  }, [items]);
  const programas = useMemo(() => uniqueOptions(items.map((item) => item.programa)), [items]);
  const modulos = useMemo(() => uniqueOptions(items.map((item) => item.modulo)), [items]);

  const filteredItems = useMemo(() => {
    const search = normalized(query.trim());
    return items.filter((item) => {
      if (cicloId && item.cicloId !== cicloId) return false;
      if (programa && item.programa !== programa) return false;
      if (modulo && item.modulo !== modulo) return false;
      if (status === "generated" && !item.generado) return false;
      if (status === "pending" && item.generado) return false;
      if (!search) return true;
      return normalized(`${item.estudiante} ${item.dni} ${item.programa} ${item.modulo}`).includes(search);
    });
  }, [cicloId, items, modulo, programa, query, status]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filteredItems.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const allPageSelected = pageItems.length > 0 && pageItems.every((item) => selected.has(item.key));

  function resetPage() {
    setPage(1);
    setError("");
  }

  function toggle(key: string) {
    const next = new Set(selected);
    if (next.has(key)) {
      next.delete(key);
      setError("");
    } else if (next.size >= MAX_SELECTION) {
      setError(`Cada bloque admite hasta ${MAX_SELECTION} certificados.`);
      return;
    } else {
      next.add(key);
      setError("");
    }
    setSelected(next);
  }

  function togglePage() {
    const next = new Set(selected);
    if (allPageSelected) {
      for (const item of pageItems) next.delete(item.key);
      setError("");
    } else {
      let reachedLimit = false;
      for (const item of pageItems) {
        if (next.has(item.key)) continue;
        if (next.size >= MAX_SELECTION) {
          reachedLimit = true;
          break;
        }
        next.add(item.key);
      }
      setError(reachedLimit ? `Se seleccionaron los primeros ${MAX_SELECTION}; ese es el limite por bloque.` : "");
    }
    setSelected(next);
  }

  async function downloadBlock() {
    const selectedItems = items
      .filter((item) => selected.has(item.key))
      .map((item) => ({ estudianteId: item.estudianteId, grupoId: item.grupoId }));
    if (!selectedItems.length) return;

    setLoading(true);
    setError("");
    try {
      const response = await fetch("/director/certificados-modulares/bloques/zip", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: selectedItems, version })
      });
      const contentType = response.headers.get("Content-Type") ?? "";

      if (!response.ok) {
        const message = contentType.includes("application/json")
          ? String((await response.json() as { error?: string }).error ?? "No se pudo generar el bloque.")
          : "No se pudo generar el bloque.";
        throw new Error(message);
      }
      if (!contentType.includes("application/zip")) {
        window.location.assign(response.url);
        return;
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = downloadName(response.headers.get("Content-Disposition"));
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setSelected(new Set());
      setOpen(false);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo generar el bloque.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <section className="mb-6 rounded-lg border border-brand-200 bg-brand-50/60 p-4 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-ink-900">Generacion por bloque</h2>
            <p className="mt-1 text-sm text-ink-600">
              {items.length} certificados listos. Selecciona hasta {MAX_SELECTION} sin ocupar espacio en esta pantalla.
            </p>
          </div>
          <button type="button" className="btn-primary" onClick={() => setOpen(true)} disabled={!items.length}>
            <Archive className="h-4 w-4" />
            Armar bloque de certificados
          </button>
        </div>
      </section>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/60 p-2 backdrop-blur-sm md:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !loading) setOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="batch-dialog-title"
            className="flex max-h-[calc(100vh-1rem)] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl md:max-h-[calc(100vh-3rem)]"
          >
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-ink-100 bg-brand-50/60 p-4 md:p-5">
              <div>
                <h2 id="batch-dialog-title" className="text-lg font-bold text-ink-900">Armar bloque de certificados modulares</h2>
                <p className="mt-1 text-sm text-ink-600">
                  Combina estudiantes de distintos ciclos. La seleccion se conserva al cambiar filtros o paginas.
                </p>
              </div>
              <button
                type="button"
                className="rounded-md p-2 text-ink-500 transition-colors hover:bg-white hover:text-ink-900"
                onClick={() => setOpen(false)}
                disabled={loading}
                aria-label="Cerrar"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="shrink-0 border-b border-ink-100 p-4">
              <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-5">
                <select
                  className="input"
                  value={cicloId}
                  onChange={(event) => { setCicloId(event.target.value); resetPage(); }}
                  aria-label="Filtrar por ciclo academico"
                >
                  <option value="">Todos los ciclos</option>
                  {ciclos.map((ciclo) => <option key={ciclo.id} value={ciclo.id}>{ciclo.nombre}</option>)}
                </select>
                <select
                  className="input"
                  value={programa}
                  onChange={(event) => { setPrograma(event.target.value); resetPage(); }}
                  aria-label="Filtrar por programa"
                >
                  <option value="">Todos los programas</option>
                  {programas.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                <select
                  className="input"
                  value={modulo}
                  onChange={(event) => { setModulo(event.target.value); resetPage(); }}
                  aria-label="Filtrar por modulo"
                >
                  <option value="">Todos los modulos</option>
                  {modulos.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                <select
                  className="input"
                  value={status}
                  onChange={(event) => { setStatus(event.target.value); resetPage(); }}
                  aria-label="Filtrar por estado"
                >
                  <option value="">Todos los estados</option>
                  <option value="pending">Por generar</option>
                  <option value="generated">Ya generados</option>
                </select>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-300" />
                  <input
                    className="input pl-9"
                    value={query}
                    onChange={(event) => { setQuery(event.target.value); resetPage(); }}
                    placeholder="Nombre o DNI"
                  />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-ink-500">{filteredItems.length} resultados</p>
                <button type="button" className="btn-secondary" onClick={togglePage} disabled={!pageItems.length}>
                  {allPageSelected ? "Quitar esta pagina" : "Seleccionar esta pagina"}
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-auto">
              <table className="table min-w-[850px]">
                <thead className="sticky top-0 z-10 bg-white shadow-sm">
                  <tr>
                    <th className="w-12">Elegir</th>
                    <th>Estudiante</th>
                    <th>Ciclo academico</th>
                    <th>Programa / modulo</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((item) => (
                    <tr key={item.key}>
                      <td>
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
                          checked={selected.has(item.key)}
                          onChange={() => toggle(item.key)}
                          aria-label={`Seleccionar ${item.estudiante}`}
                        />
                      </td>
                      <td>
                        <p className="font-medium text-ink-900">{item.estudiante}</p>
                        <p className="font-mono text-xs text-ink-500">DNI {item.dni}</p>
                      </td>
                      <td>{item.ciclo}</td>
                      <td>
                        <p className="font-medium text-ink-800">{item.programa}</p>
                        <p className="text-xs text-ink-500">{item.modulo}</p>
                      </td>
                      <td>
                        <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ring-1 ${
                          item.generado
                            ? "bg-blue-50 text-blue-700 ring-blue-200"
                            : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        }`}>
                          {item.generado ? "Ya generado" : "Por generar"}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!pageItems.length ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-ink-500">No hay certificados listos con esos filtros.</td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-ink-100 bg-ink-50/70 px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-ink-600">
                <span>Mostrar</span>
                <select
                  className="rounded-md border border-ink-200 bg-white px-2 py-1"
                  value={pageSize}
                  onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}
                  aria-label="Resultados por pagina"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
                <span>por pagina</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn-secondary px-2"
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage <= 1}
                  aria-label="Pagina anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-28 text-center text-sm font-semibold text-ink-600">
                  Pagina {currentPage} de {totalPages}
                </span>
                <button
                  type="button"
                  className="btn-secondary px-2"
                  onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage >= totalPages}
                  aria-label="Pagina siguiente"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <footer className="shrink-0 border-t border-ink-100 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4">
                  <p className="text-sm font-semibold text-ink-700">
                    {selected.size} de {MAX_SELECTION} certificados seleccionados
                  </p>
                  <label className="flex items-center gap-2 text-sm font-semibold text-ink-700">
                    Diseño
                    <select
                      className="rounded-md border border-ink-200 bg-white px-3 py-2"
                      value={version}
                      onChange={(event) => setVersion(event.target.value as "clasica" | "moderna")}
                      disabled={loading}
                    >
                      <option value="clasica">Clasico original</option>
                      <option value="moderna">Moderno actualizado</option>
                    </select>
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.size ? (
                    <button type="button" className="btn-secondary" onClick={() => { setSelected(new Set()); setError(""); }} disabled={loading}>
                      <X className="h-4 w-4" />
                      Limpiar seleccion
                    </button>
                  ) : null}
                  <button type="button" className="btn-primary" onClick={downloadBlock} disabled={!selected.size || loading}>
                    {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
                    {loading ? "Generando bloque..." : `Generar y descargar (${selected.size})`}
                  </button>
                </div>
                {error ? <p className="w-full text-right text-xs font-semibold text-red-600" role="alert">{error}</p> : null}
              </div>
            </footer>
          </section>
        </div>
      ) : null}
    </>
  );
}
