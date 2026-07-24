"use client";

import { useMemo, useState } from "react";

import type { CetproCertificationRow } from "@/lib/certification-summary";

type TipoFiltro = "todos" | "auxiliar" | "tecnico";

export function CertificationOverview({ rows }: { rows: CetproCertificationRow[] }) {
  const [cetproId, setCetproId] = useState("todos");
  const [tipo, setTipo] = useState<TipoFiltro>("todos");

  const filteredRows = useMemo(
    () => rows.filter((row) => cetproId === "todos" || row.cetproId === cetproId),
    [cetproId, rows]
  );

  const allTotals = rows.reduce(
    (acc, row) => ({
      auxiliarTecnico: acc.auxiliarTecnico + row.auxiliarTecnico,
      tecnico: acc.tecnico + row.tecnico
    }),
    { auxiliarTecnico: 0, tecnico: 0 }
  );

  const filteredTotals = filteredRows.reduce(
    (acc, row) => ({
      auxiliarTecnico: acc.auxiliarTecnico + row.auxiliarTecnico,
      tecnico: acc.tecnico + row.tecnico
    }),
    { auxiliarTecnico: 0, tecnico: 0 }
  );

  const chartValues = {
    auxiliarTecnico: tipo === "tecnico" ? 0 : filteredTotals.auxiliarTecnico,
    tecnico: tipo === "auxiliar" ? 0 : filteredTotals.tecnico
  };
  const chartTotal = chartValues.auxiliarTecnico + chartValues.tecnico;
  const auxiliarDeg = chartTotal ? (chartValues.auxiliarTecnico / chartTotal) * 360 : 0;
  const chartBackground = chartTotal
    ? `conic-gradient(#0f766e 0deg ${auxiliarDeg}deg, #0369a1 ${auxiliarDeg}deg 360deg)`
    : "conic-gradient(#e2e8f0 0deg 360deg)";

  return (
    <section className="mt-6 space-y-6">
      <div className="surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink-900">Certificaciones por CETPRO</h2>
            <p className="mt-1 text-sm leading-6 text-ink-500">Vista comparativa de auxiliar tecnico y tecnico.</p>
          </div>
          <div className="grid gap-2 text-sm sm:grid-cols-3">
            <div className="rounded-lg border border-ink-100 bg-ink-50 px-3.5 py-2.5">
              <span className="block text-xs font-semibold text-ink-500">CETPRO</span>
              <span className="text-lg font-bold tabular-nums text-ink-900">{rows.length}</span>
            </div>
            <div className="rounded-lg border border-brand-100 bg-brand-50 px-3.5 py-2.5">
              <span className="block text-xs font-semibold text-brand-700">Auxiliar tecnico</span>
              <span className="text-lg font-bold tabular-nums text-brand-800">{allTotals.auxiliarTecnico}</span>
            </div>
            <div className="rounded-lg border border-sky-100 bg-sky-50 px-3.5 py-2.5">
              <span className="block text-xs font-semibold text-sky-700">Tecnico</span>
              <span className="text-lg font-bold tabular-nums text-sky-800">{allTotals.tecnico}</span>
            </div>
          </div>
        </div>

        <div className="table-wrap mt-5 shadow-none">
          <table className="table">
            <thead>
              <tr>
                <th>CETPRO</th>
                <th>UGEL</th>
                <th>Auxiliar tecnico</th>
                <th>Tecnico</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.cetproId}>
                  <td className="font-medium text-ink-900">{row.cetproNombre}</td>
                  <td>{row.ugelNombre}</td>
                  <td>{row.auxiliarTecnico}</td>
                  <td>{row.tecnico}</td>
                  <td>{row.auxiliarTecnico + row.tecnico}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="surface p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-ink-900">Rueda de certificaciones</h2>
            <p className="mt-1 text-sm leading-6 text-ink-500">Filtra por CETPRO y tipo de certificacion.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:w-[520px]">
            <div>
              <label className="label">CETPRO</label>
              <select value={cetproId} onChange={(event) => setCetproId(event.target.value)} className="input mt-1">
                <option value="todos">Todos los CETPRO</option>
                {rows.map((row) => (
                  <option key={row.cetproId} value={row.cetproId}>
                    {row.cetproNombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Tipo</label>
              <select value={tipo} onChange={(event) => setTipo(event.target.value as TipoFiltro)} className="input mt-1">
                <option value="todos">Auxiliar y tecnico</option>
                <option value="auxiliar">Auxiliar tecnico</option>
                <option value="tecnico">Tecnico</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[260px_1fr] lg:items-center">
          <div className="mx-auto flex h-56 w-56 items-center justify-center rounded-full p-8 shadow-card ring-8 ring-ink-50" style={{ background: chartBackground }}>
            <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white text-center shadow-inner ring-1 ring-ink-100">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-500">Total</span>
              <span className="text-3xl font-bold tabular-nums tracking-tight text-ink-900">{chartTotal}</span>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-brand-100 bg-brand-50 p-4">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-brand-700" />
                <span className="text-sm font-semibold text-brand-800">Auxiliar tecnico</span>
              </div>
              <p className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-brand-900">{chartValues.auxiliarTecnico}</p>
            </div>
            <div className="rounded-xl border border-sky-100 bg-sky-50 p-4">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-sky-700" />
                <span className="text-sm font-semibold text-sky-800">Tecnico</span>
              </div>
              <p className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-sky-900">{chartValues.tecnico}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
