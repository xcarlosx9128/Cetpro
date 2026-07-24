"use client";

import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Award,
  BadgeCheck,
  BarChart3,
  Building2,
  FileCheck2,
  FileClock,
  MapPinned,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  UsersRound
} from "lucide-react";
import { useMemo, useState } from "react";

import type { RegionalDashboardData } from "@/lib/regional-dashboard";

type UgelMetric = "estudiantes" | "documentos" | "validados";

type CetproRow = {
  id: string;
  ugelId: string;
  nombre: string;
  codigoModular: string;
  estudiantes: number;
  certificados: number;
  titulos: number;
  documentos: number;
  validados: number;
  pendientes: number;
  observados: number;
  anulados: number;
};

const numberFormatter = new Intl.NumberFormat("es-PE");
const monthNames = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function monthKey(value: string) {
  return value.slice(0, 7);
}

function addMonths(value: string, amount: number) {
  const [year, month] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + amount, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(value: string) {
  const [year, month] = value.split("-");
  return `${monthNames[Number(month) - 1]} ${year.slice(2)}`;
}

function lastMonths(end: string, total: number) {
  return Array.from({ length: total }, (_, index) => addMonths(end, index - total + 1));
}

function periodMonths(start: string, end: string) {
  const values: string[] = [];
  let cursor = monthKey(start);
  const last = monthKey(end);

  while (cursor <= last && values.length < 36) {
    values.push(cursor);
    cursor = addMonths(cursor, 1);
  }

  return values.length > 18 ? values.slice(-18) : values;
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "brand"
}: {
  label: string;
  value: number;
  detail: string;
  icon: LucideIcon;
  tone?: "brand" | "blue" | "amber" | "violet";
}) {
  const tones = {
    brand: "bg-brand-50 text-brand-700 ring-brand-100",
    blue: "bg-sky-50 text-sky-700 ring-sky-100",
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
    violet: "bg-violet-50 text-violet-700 ring-violet-100"
  };

  return (
    <article className="group relative overflow-hidden rounded-xl border border-ink-200 bg-white p-4 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-soft sm:p-5">
      <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-brand-400 via-brand-500 to-transparent opacity-70" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink-600">{label}</p>
          <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-ink-900">
            {numberFormatter.format(value)}
          </p>
          <p className="mt-1 truncate text-xs text-ink-400" title={detail}>{detail}</p>
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset transition-transform group-hover:scale-105 ${tones[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

export function RegionalAnalyticsDashboard({ data }: { data: RegionalDashboardData }) {
  const [ugelId, setUgelId] = useState("todos");
  const [cetproId, setCetproId] = useState("todos");
  const [periodoId, setPeriodoId] = useState("todos");
  const [ugelMetric, setUgelMetric] = useState<UgelMetric>("documentos");
  const [showAllCetpros, setShowAllCetpros] = useState(false);

  const cetprosDisponibles = useMemo(
    () => data.cetpros.filter((cetpro) => ugelId === "todos" || cetpro.ugelId === ugelId),
    [data.cetpros, ugelId]
  );

  const cetprosFiltrados = useMemo(
    () => cetprosDisponibles.filter((cetpro) => cetproId === "todos" || cetpro.id === cetproId),
    [cetproId, cetprosDisponibles]
  );

  const cetproIds = useMemo(() => new Set(cetprosFiltrados.map((cetpro) => cetpro.id)), [cetprosFiltrados]);

  const documentosFiltrados = useMemo(
    () => data.documentos.filter((item) => cetproIds.has(item.cetproId) && (periodoId === "todos" || item.periodoAcademicoId === periodoId)),
    [cetproIds, data.documentos, periodoId]
  );

  const rows = useMemo(() => {
    const byCetpro = new Map<string, CetproRow>();
    for (const cetpro of cetprosFiltrados) {
      byCetpro.set(cetpro.id, {
        id: cetpro.id,
        ugelId: cetpro.ugelId,
        nombre: cetpro.nombre,
        codigoModular: cetpro.codigoModular,
        estudiantes: cetpro.estudiantes,
        certificados: 0,
        titulos: 0,
        documentos: 0,
        validados: 0,
        pendientes: 0,
        observados: 0,
        anulados: 0
      });
    }

    for (const item of documentosFiltrados) {
      const row = byCetpro.get(item.cetproId);
      if (!row) continue;
      row.documentos += item.total;
      if (item.tipo === "CERTIFICADO") row.certificados += item.total;
      else row.titulos += item.total;
      if (item.estado === "VALIDADO") row.validados += item.total;
      if (item.estado === "BORRADOR" || item.estado === "OBSERVADO") row.pendientes += item.total;
      if (item.estado === "OBSERVADO") row.observados += item.total;
      if (item.estado === "ANULADO") row.anulados += item.total;
    }

    return [...byCetpro.values()];
  }, [cetprosFiltrados, documentosFiltrados]);

  const totals = useMemo(
    () => rows.reduce(
      (acc, row) => ({
        estudiantes: acc.estudiantes + row.estudiantes,
        certificados: acc.certificados + row.certificados,
        titulos: acc.titulos + row.titulos,
        documentos: acc.documentos + row.documentos,
        validados: acc.validados + row.validados,
        pendientes: acc.pendientes + row.pendientes,
        observados: acc.observados + row.observados,
        anulados: acc.anulados + row.anulados
      }),
      { estudiantes: 0, certificados: 0, titulos: 0, documentos: 0, validados: 0, pendientes: 0, observados: 0, anulados: 0 }
    ),
    [rows]
  );

  const ugelRows = useMemo(() => {
    const rowsById = new Map(rows.map((row) => [row.id, row]));
    return data.ugeles
      .map((ugel) => {
        const cetpros = cetprosFiltrados.filter((cetpro) => cetpro.ugelId === ugel.id);
        const metrics = cetpros.map((cetpro) => rowsById.get(cetpro.id)).filter((row): row is CetproRow => Boolean(row));
        return {
          ...ugel,
          cetpros: cetpros.length,
          estudiantes: metrics.reduce((sum, row) => sum + row.estudiantes, 0),
          documentos: metrics.reduce((sum, row) => sum + row.documentos, 0),
          validados: metrics.reduce((sum, row) => sum + row.validados, 0)
        };
      })
      .filter((ugel) => ugel.cetpros > 0)
      .sort((a, b) => b[ugelMetric] - a[ugelMetric] || a.nombre.localeCompare(b.nombre));
  }, [cetprosFiltrados, data.ugeles, rows, ugelMetric]);

  const maxUgelValue = Math.max(1, ...ugelRows.map((ugel) => ugel[ugelMetric]));
  const selectedPeriod = data.periodos.find((periodo) => periodo.id === periodoId);
  const timeline = useMemo(() => {
    const filtered = data.lineaTiempo.filter(
      (item) => cetproIds.has(item.cetproId) && (periodoId === "todos" || item.periodoAcademicoId === periodoId)
    );
    const latestMonth = filtered.at(-1)?.mes ?? monthKey(data.generadoEn);
    const months = selectedPeriod
      ? periodMonths(selectedPeriod.fechaInicio, selectedPeriod.fechaFin)
      : lastMonths(latestMonth, 12);
    const values = new Map(months.map((mes) => [mes, { mes, certificados: 0, titulos: 0, total: 0 }]));

    for (const item of filtered) {
      const point = values.get(item.mes);
      if (!point) continue;
      if (item.tipo === "CERTIFICADO") point.certificados += item.total;
      else point.titulos += item.total;
      point.total += item.total;
    }

    return [...values.values()];
  }, [cetproIds, data.generadoEn, data.lineaTiempo, periodoId, selectedPeriod]);

  const timelineMax = Math.max(4, ...timeline.map((point) => point.total));
  const chartWidth = Math.max(720, timeline.length * 68);
  const chartHeight = 270;
  const chartLeft = 44;
  const chartRight = 20;
  const chartTop = 18;
  const chartBottom = 48;
  const plotHeight = chartHeight - chartTop - chartBottom;
  const plotWidth = chartWidth - chartLeft - chartRight;
  const step = plotWidth / Math.max(1, timeline.length);
  const barWidth = Math.min(30, step * 0.48);
  const linePoints = timeline.map((point, index) => {
    const x = chartLeft + step * index + step / 2;
    const y = chartTop + plotHeight - (point.total / timelineMax) * plotHeight;
    return `${x},${y}`;
  }).join(" ");

  const rankedRows = [...rows].sort(
    (a, b) => b.documentos - a.documentos || b.estudiantes - a.estudiantes || a.nombre.localeCompare(b.nombre)
  );
  const visibleRows = showAllCetpros ? rankedRows : rankedRows.slice(0, 8);
  const maxRanking = Math.max(1, ...rankedRows.map((row) => row.documentos));
  const statusTotal = totals.documentos;
  const borradores = totals.pendientes - totals.observados;
  const coverageCount = rows.filter((row) => row.estudiantes > 0 || row.documentos > 0).length;
  const coveragePercent = rows.length ? Math.round((coverageCount / rows.length) * 100) : 0;

  const selectedUgel = data.ugeles.find((ugel) => ugel.id === ugelId);
  const selectedCetpro = data.cetpros.find((cetpro) => cetpro.id === cetproId);
  const scopeLabel = selectedCetpro?.nombre ?? selectedUgel?.nombre ?? "Toda la región";
  const periodLabel = selectedPeriod?.nombre ?? "Todos los periodos";

  function changeUgel(nextUgelId: string) {
    setUgelId(nextUgelId);
    const currentCetpro = data.cetpros.find((cetpro) => cetpro.id === cetproId);
    if (currentCetpro && nextUgelId !== "todos" && currentCetpro.ugelId !== nextUgelId) setCetproId("todos");
  }

  function resetFilters() {
    setUgelId("todos");
    setCetproId("todos");
    setPeriodoId("todos");
    setUgelMetric("documentos");
    setShowAllCetpros(false);
  }

  return (
    <div className="space-y-6">
      <section className="surface overflow-hidden">
        <div className="border-b border-ink-100 bg-gradient-to-r from-brand-50/80 via-white to-sky-50/60 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3">
              <span className="icon-tile h-10 w-10"><SlidersHorizontal className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <h2 className="font-bold text-ink-900">Explorador regional</h2>
                <p className="mt-0.5 text-sm text-ink-500">Los indicadores y gráficos cambian al instante con cada selección.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full border border-brand-100 bg-white px-3 py-1.5 text-brand-800">{scopeLabel}</span>
              <span className="rounded-full border border-sky-100 bg-white px-3 py-1.5 text-sky-800">{periodLabel}</span>
            </div>
          </div>
        </div>

        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[1fr_1.35fr_1fr_auto] xl:items-end">
          <div>
            <label className="label" htmlFor="dashboard-ugel">UGEL</label>
            <select id="dashboard-ugel" className="input mt-1.5" value={ugelId} onChange={(event) => changeUgel(event.target.value)}>
              <option value="todos">Todas las UGEL</option>
              {data.ugeles.map((ugel) => <option key={ugel.id} value={ugel.id}>{ugel.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="dashboard-cetpro">CETPRO</label>
            <select id="dashboard-cetpro" className="input mt-1.5" value={cetproId} onChange={(event) => setCetproId(event.target.value)}>
              <option value="todos">Todos los CETPRO ({cetprosDisponibles.length})</option>
              {cetprosDisponibles.map((cetpro) => <option key={cetpro.id} value={cetpro.id}>{cetpro.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="dashboard-periodo">Periodo documental</label>
            <select id="dashboard-periodo" className="input mt-1.5" value={periodoId} onChange={(event) => setPeriodoId(event.target.value)}>
              <option value="todos">Todos los periodos</option>
              {data.periodos.map((periodo) => <option key={periodo.id} value={periodo.id}>{periodo.nombre}</option>)}
            </select>
          </div>
          <button type="button" className="btn-secondary w-full xl:w-auto" onClick={resetFilters}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Limpiar
          </button>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6" aria-live="polite">
        <MetricCard label="CETPRO" value={rows.length} detail="En el ámbito seleccionado" icon={Building2} />
        <MetricCard label="Estudiantes" value={totals.estudiantes} detail="Registros activos" icon={UsersRound} tone="blue" />
        <MetricCard label="Certificados" value={totals.certificados} detail={periodLabel} icon={FileCheck2} />
        <MetricCard label="Títulos" value={totals.titulos} detail={periodLabel} icon={Award} tone="violet" />
        <MetricCard label="Validados" value={totals.validados} detail="Listos para verificación" icon={BadgeCheck} tone="blue" />
        <MetricCard label="Pendientes" value={totals.pendientes} detail="Borradores y observados" icon={FileClock} tone="amber" />
      </div>

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
        <section className="surface p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="icon-tile h-10 w-10"><BarChart3 className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <h2 className="font-bold text-ink-900">Comparativo por UGEL</h2>
                <p className="mt-1 text-sm text-ink-500">Selecciona una barra para enfocar el tablero.</p>
              </div>
            </div>
            <div className="inline-flex rounded-lg border border-ink-200 bg-ink-50 p-1 text-xs font-semibold">
              {([
                ["estudiantes", "Estudiantes"],
                ["documentos", "Documentos"],
                ["validados", "Validados"]
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setUgelMetric(value)}
                  className={`rounded-md px-2.5 py-1.5 transition ${ugelMetric === value ? "bg-white text-brand-800 shadow-sm" : "text-ink-500 hover:text-ink-800"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 space-y-4">
            {ugelRows.map((ugel, index) => {
              const value = ugel[ugelMetric];
              const width = value ? Math.max(4, (value / maxUgelValue) * 100) : 0;
              return (
                <button
                  key={ugel.id}
                  type="button"
                  onClick={() => changeUgel(ugelId === ugel.id && cetproId === "todos" ? "todos" : ugel.id)}
                  className={`group block w-full rounded-lg p-2 text-left transition hover:bg-ink-50 ${ugelId === ugel.id ? "bg-brand-50 ring-1 ring-brand-100" : ""}`}
                  aria-label={`Filtrar por ${ugel.nombre}: ${numberFormatter.format(value)} ${ugelMetric}`}
                >
                  <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-semibold text-ink-800"><span className="mr-2 text-xs text-ink-400">{index + 1}</span>{ugel.nombre}</span>
                    <span className="shrink-0 font-bold tabular-nums text-ink-900">{numberFormatter.format(value)}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-ink-100">
                    <span className="block h-full rounded-full bg-gradient-to-r from-brand-500 to-sky-500 transition-all duration-500" style={{ width: `${width}%` }} />
                  </div>
                  <p className="mt-1.5 text-xs text-ink-400">{ugel.cetpros} CETPRO · {ugel.provincia}</p>
                </button>
              );
            })}
            {!ugelRows.length ? <p className="rounded-lg bg-ink-50 p-5 text-center text-sm text-ink-500">No hay UGEL para la selección actual.</p> : null}
          </div>
        </section>

        <section className="surface min-w-0 p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="icon-tile h-10 w-10 bg-sky-50 text-sky-700 ring-sky-100"><TrendingUp className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <h2 className="font-bold text-ink-900">Línea de tiempo documental</h2>
                <p className="mt-1 text-sm text-ink-500">Emisiones mensuales de certificados y títulos.</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 text-xs font-semibold text-ink-600">
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-brand-600" />Certificados</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-sky-600" />Títulos</span>
              <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 bg-amber-500" />Total</span>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto rounded-xl border border-ink-100 bg-gradient-to-b from-ink-50/80 to-white">
            <svg width={chartWidth} height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label={`Línea de tiempo de documentos para ${scopeLabel}`}>
              {[0, 1, 2, 3, 4].map((tick) => {
                const y = chartTop + (plotHeight / 4) * tick;
                const value = Math.round(timelineMax * (1 - tick / 4));
                return (
                  <g key={tick}>
                    <line x1={chartLeft} x2={chartWidth - chartRight} y1={y} y2={y} stroke="#dde4ec" strokeDasharray="4 5" />
                    <text x={chartLeft - 9} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">{value}</text>
                  </g>
                );
              })}
              {timeline.map((point, index) => {
                const center = chartLeft + step * index + step / 2;
                const certificateHeight = (point.certificados / timelineMax) * plotHeight;
                const titleHeight = (point.titulos / timelineMax) * plotHeight;
                const baseY = chartTop + plotHeight;
                return (
                  <g key={point.mes}>
                    <rect x={center - barWidth / 2} y={baseY - certificateHeight} width={barWidth} height={certificateHeight} rx="4" fill="#197b6b">
                      <title>{`${monthLabel(point.mes)}: ${point.certificados} certificados`}</title>
                    </rect>
                    <rect x={center - barWidth / 2} y={baseY - certificateHeight - titleHeight} width={barWidth} height={titleHeight} rx="4" fill="#0284c7">
                      <title>{`${monthLabel(point.mes)}: ${point.titulos} títulos`}</title>
                    </rect>
                    <text x={center} y={chartHeight - 20} textAnchor="middle" fontSize="11" fill="#64748b">{monthLabel(point.mes)}</text>
                  </g>
                );
              })}
              {timeline.some((point) => point.total > 0) ? (
                <>
                  <polyline points={linePoints} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                  {timeline.map((point, index) => {
                    const x = chartLeft + step * index + step / 2;
                    const y = chartTop + plotHeight - (point.total / timelineMax) * plotHeight;
                    return <circle key={point.mes} cx={x} cy={y} r="3.5" fill="#fff" stroke="#f59e0b" strokeWidth="2"><title>{`${monthLabel(point.mes)}: ${point.total} documentos`}</title></circle>;
                  })}
                </>
              ) : null}
            </svg>
          </div>
          {!timeline.some((point) => point.total > 0) ? (
            <p className="mt-3 rounded-lg bg-ink-50 px-4 py-3 text-sm text-ink-500">Aún no hay emisiones documentales para estos filtros.</p>
          ) : null}
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <section className="surface overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-ink-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3">
              <span className="icon-tile h-10 w-10"><MapPinned className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <h2 className="font-bold text-ink-900">Actividad por CETPRO</h2>
                <p className="mt-1 text-sm text-ink-500">Ranking del ámbito y periodo seleccionados.</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-ink-500">{rows.length} resultados</span>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>CETPRO</th>
                  <th>UGEL</th>
                  <th>Estudiantes</th>
                  <th>Certificados</th>
                  <th>Títulos</th>
                  <th>Validados</th>
                  <th>Actividad</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => {
                  const ugel = data.ugeles.find((item) => item.id === row.ugelId);
                  return (
                    <tr key={row.id}>
                      <td>
                        <button type="button" onClick={() => { setUgelId(row.ugelId); setCetproId(row.id); }} className="text-left font-semibold text-ink-900 hover:text-brand-700">
                          {row.nombre}
                          <span className="mt-0.5 block text-xs font-normal text-ink-400">Código {row.codigoModular}</span>
                        </button>
                      </td>
                      <td>{ugel?.nombre ?? "-"}</td>
                      <td className="font-semibold tabular-nums text-ink-900">{numberFormatter.format(row.estudiantes)}</td>
                      <td className="tabular-nums">{numberFormatter.format(row.certificados)}</td>
                      <td className="tabular-nums">{numberFormatter.format(row.titulos)}</td>
                      <td className="tabular-nums text-brand-700">{numberFormatter.format(row.validados)}</td>
                      <td className="min-w-32">
                        <div className="flex items-center gap-2">
                          <div className="h-2 w-20 overflow-hidden rounded-full bg-ink-100"><span className="block h-full rounded-full bg-brand-500" style={{ width: `${(row.documentos / maxRanking) * 100}%` }} /></div>
                          <span className="font-semibold tabular-nums text-ink-700">{row.documentos}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!visibleRows.length ? <tr><td colSpan={7} className="py-10 text-center text-ink-500">No hay CETPRO para los filtros seleccionados.</td></tr> : null}
              </tbody>
            </table>
          </div>
          {rankedRows.length > 8 ? (
            <div className="border-t border-ink-100 p-4 text-center">
              <button type="button" className="text-sm font-semibold text-brand-700 hover:text-brand-800" onClick={() => setShowAllCetpros((current) => !current)}>
                {showAllCetpros ? "Ver solo los primeros 8" : `Ver los ${rankedRows.length} CETPRO`}
              </button>
            </div>
          ) : null}
        </section>

        <div className="space-y-6">
          <section className="surface p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="icon-tile h-10 w-10 bg-amber-50 text-amber-700 ring-amber-100"><Activity className="h-4 w-4" aria-hidden="true" /></span>
              <div>
                <h2 className="font-bold text-ink-900">Estado documental</h2>
                <p className="mt-1 text-sm text-ink-500">Distribución de {numberFormatter.format(statusTotal)} documentos.</p>
              </div>
            </div>
            <div className="mt-5 space-y-4">
              {[
                { label: "Validados", value: totals.validados, color: "bg-brand-600" },
                { label: "Borradores", value: borradores, color: "bg-slate-400" },
                { label: "Observados", value: totals.observados, color: "bg-amber-500" },
                { label: "Anulados", value: totals.anulados, color: "bg-red-500" }
              ].map((item) => {
                const percent = statusTotal ? Math.round((item.value / statusTotal) * 100) : 0;
                return (
                  <div key={item.label}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium text-ink-600">{item.label}</span>
                      <span className="font-semibold tabular-nums text-ink-900">{numberFormatter.format(item.value)} <span className="text-xs text-ink-400">({percent}%)</span></span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-ink-100"><span className={`block h-full rounded-full ${item.color}`} style={{ width: `${percent}%` }} /></div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-brand-100 bg-gradient-to-br from-brand-700 to-brand-900 p-5 text-white shadow-card">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-100">Cobertura del ámbito</p>
                <p className="mt-2 text-4xl font-bold tabular-nums">{coveragePercent}%</p>
                <p className="mt-2 text-sm leading-6 text-brand-50/90">{coverageCount} de {rows.length} CETPRO tienen estudiantes o actividad documental registrada.</p>
              </div>
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 ring-1 ring-inset ring-white/20"><Building2 className="h-5 w-5" aria-hidden="true" /></span>
            </div>
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/15"><span className="block h-full rounded-full bg-white" style={{ width: `${coveragePercent}%` }} /></div>
          </section>
        </div>
      </div>

      <p className="text-xs leading-5 text-ink-400">El filtro de periodo se aplica a documentos y emisiones. El total de estudiantes corresponde a registros activos del ámbito seleccionado.</p>
    </div>
  );
}
