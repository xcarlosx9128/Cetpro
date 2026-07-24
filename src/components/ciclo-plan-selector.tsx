"use client";

import { Fragment, useMemo, useState } from "react";

export type CicloPlanOption = {
  codigoProgramaCnof: string;
  nivelFormacionId: number;
  nombrePrograma: string;
  actividadEconomica: string;
};

export type CicloDocenteOption = {
  id: string;
  dni: string;
  nombres: string;
  apellidos: string;
  estado: boolean;
};

type IncomingGroupConfig = {
  numeroModulo?: number;
  docenteId?: string | null;
};

type GroupConfig = {
  numeroModulo: number;
  docenteId: string;
};

export function CicloPlanSelector({
  planes,
  docentes = [],
  selectedGroupConfigs = {}
}: {
  planes: CicloPlanOption[];
  docentes?: CicloDocenteOption[];
  selectedGroupConfigs?: Record<string, IncomingGroupConfig[]>;
}) {
  const [query, setQuery] = useState("");
  const [nivel, setNivel] = useState("todos");
  const [actividad, setActividad] = useState("todas");
  const [selectedOnly, setSelectedOnly] = useState(false);
  const [selectedCodes, setSelectedCodes] = useState(() => new Set(Object.keys(selectedGroupConfigs)));
  const [groupConfigsByCode, setGroupConfigsByCode] = useState<Record<string, GroupConfig[]>>(() =>
    Object.fromEntries(
      Object.entries(selectedGroupConfigs).map(([code, groups]) => {
        const plan = planes.find((item) => item.codigoProgramaCnof === code);
        return [code, plan ? normalizeGroups(plan, groups.length || 1, groups) : normalizeLooseGroups(groups)];
      })
    )
  );

  const actividades = useMemo(
    () => [...new Set(planes.map((plan) => plan.actividadEconomica).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [planes]
  );

  const filteredPlanes = useMemo(() => {
    const text = query.trim().toLowerCase();
    return planes.filter((plan) => {
      const matchesText =
        !text ||
        plan.codigoProgramaCnof.toLowerCase().includes(text) ||
        plan.nombrePrograma.toLowerCase().includes(text) ||
        plan.actividadEconomica.toLowerCase().includes(text);
      const matchesNivel = nivel === "todos" || plan.nivelFormacionId === Number(nivel);
      const matchesActividad = actividad === "todas" || plan.actividadEconomica === actividad;
      const matchesSelected = !selectedOnly || selectedCodes.has(plan.codigoProgramaCnof);
      return matchesText && matchesNivel && matchesActividad && matchesSelected;
    });
  }, [actividad, nivel, planes, query, selectedCodes, selectedOnly]);

  const totalGroups = [...selectedCodes].reduce((sum, code) => sum + (groupConfigsByCode[code]?.length ?? 1), 0);

  function maxModulo(plan: CicloPlanOption) {
    return plan.nivelFormacionId === 2 ? 4 : 2;
  }

  function normalizeLooseGroups(current: IncomingGroupConfig[] = []) {
    return (current.length ? current : [{ numeroModulo: 1 }]).map((group) => ({
      numeroModulo: Math.min(Math.max(group.numeroModulo ?? 1, 1), 4),
      docenteId: group.docenteId ?? ""
    }));
  }

  function normalizeGroups(plan: CicloPlanOption, count: number, current: IncomingGroupConfig[] = []) {
    const max = maxModulo(plan);
    return Array.from({ length: count }, (_, index) => ({
      numeroModulo: Math.min(Math.max(current[index]?.numeroModulo ?? 1, 1), max),
      docenteId: current[index]?.docenteId ?? ""
    }));
  }

  function docenteLabel(docente: CicloDocenteOption) {
    return `${docente.apellidos}, ${docente.nombres} / ${docente.dni}${docente.estado ? "" : " (inactivo)"}`;
  }

  function togglePlan(code: string, checked: boolean) {
    setSelectedCodes((current) => {
      const next = new Set(current);
      if (checked) {
        next.add(code);
      } else {
        next.delete(code);
      }
      return next;
    });
    if (checked) {
      const plan = planes.find((item) => item.codigoProgramaCnof === code);
      if (plan) {
        setGroupConfigsByCode((groups) => ({ ...groups, [code]: groups[code] ?? normalizeGroups(plan, 1) }));
      }
    }
  }

  function updateGroups(code: string, value: string) {
    const plan = planes.find((item) => item.codigoProgramaCnof === code);
    if (!plan) return;
    const parsed = Number.parseInt(value || "1", 10);
    const cantidadGrupos = Number.isFinite(parsed) ? Math.min(Math.max(parsed, 1), 50) : 1;
    setGroupConfigsByCode((current) => ({
      ...current,
      [code]: normalizeGroups(plan, cantidadGrupos, current[code])
    }));
  }

  function updateModulo(code: string, groupIndex: number, value: string) {
    const plan = planes.find((item) => item.codigoProgramaCnof === code);
    if (!plan) return;
    const max = maxModulo(plan);
    const parsed = Number.parseInt(value || "1", 10);
    const modulo = Number.isFinite(parsed) ? Math.min(Math.max(parsed, 1), max) : 1;
    setGroupConfigsByCode((current) => {
      const next = normalizeGroups(plan, current[code]?.length ?? 1, current[code]);
      next[groupIndex] = { ...next[groupIndex], numeroModulo: modulo };
      return { ...current, [code]: next };
    });
  }

  function updateDocente(code: string, groupIndex: number, value: string) {
    const plan = planes.find((item) => item.codigoProgramaCnof === code);
    if (!plan) return;
    setGroupConfigsByCode((current) => {
      const next = normalizeGroups(plan, current[code]?.length ?? 1, current[code]);
      next[groupIndex] = { ...next[groupIndex], docenteId: value };
      return { ...current, [code]: next };
    });
  }

  return (
    <div className="space-y-4">
      {[...selectedCodes].map((code) => (
        <Fragment key={code}>
          <input type="hidden" name="codigoProgramaCnof" value={code} />
          <input type="hidden" name={`cantidadGrupos_${code}`} value={groupConfigsByCode[code]?.length ?? 1} />
          {(groupConfigsByCode[code] ?? [{ numeroModulo: 1, docenteId: "" }]).map((group, index) => (
            <Fragment key={`${code}-${index}`}>
              <input type="hidden" name={`moduloGrupo_${code}_${index + 1}`} value={group.numeroModulo} />
              <input type="hidden" name={`docenteGrupo_${code}_${index + 1}`} value={group.docenteId} />
            </Fragment>
          ))}
        </Fragment>
      ))}

      <div className="grid gap-3 rounded-xl border border-ink-200 bg-ink-50/70 p-3.5 lg:grid-cols-[minmax(220px,1fr)_170px_minmax(220px,1fr)_auto] lg:p-4">
        <div>
          <label className="label">Buscar</label>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="input mt-1"
            placeholder="Codigo, curso o actividad"
          />
        </div>
        <div>
          <label className="label">Nivel</label>
          <select value={nivel} onChange={(event) => setNivel(event.target.value)} className="input mt-1">
            <option value="todos">Todos</option>
            <option value="1">Auxiliar Tecnico</option>
            <option value="2">Tecnico</option>
          </select>
        </div>
        <div>
          <label className="label">Actividad</label>
          <select value={actividad} onChange={(event) => setActividad(event.target.value)} className="input mt-1">
            <option value="todas">Todas</option>
            {actividades.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <label className="mt-6 flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-ink-200 bg-white px-3.5 text-sm font-semibold text-ink-700 shadow-sm transition hover:border-brand-200 hover:bg-brand-50">
          <input
            type="checkbox"
            checked={selectedOnly}
            onChange={(event) => setSelectedOnly(event.target.checked)}
            className="h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
          />
          Seleccionados
        </label>
      </div>

      <div className="flex flex-wrap gap-2 text-xs font-semibold text-ink-600">
        <span className="rounded-full bg-ink-100 px-2.5 py-1 ring-1 ring-inset ring-ink-200">{filteredPlanes.length} visibles</span>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 ring-1 ring-inset ring-brand-100">{selectedCodes.size} cursos</span>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700 ring-1 ring-inset ring-brand-100">{totalGroups} grupos</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {[
          { id: 1, label: "Auxiliar Tecnico" },
          { id: 2, label: "Tecnico" }
        ].map((nivelItem) => {
          if (nivel !== "todos" && Number(nivel) !== nivelItem.id) return null;
          const items = filteredPlanes.filter((plan) => plan.nivelFormacionId === nivelItem.id);
          return (
            <fieldset key={nivelItem.id} className="rounded-xl border border-ink-200 bg-white p-3 shadow-card">
              <legend className="px-2 text-sm font-bold text-ink-900">{nivelItem.label}</legend>
              <div className="mt-2 max-h-80 space-y-2 overflow-y-auto pr-1">
                {items.length ? (
                  items.map((plan) => {
                    const checked = selectedCodes.has(plan.codigoProgramaCnof);
                    const groups = normalizeGroups(plan, groupConfigsByCode[plan.codigoProgramaCnof]?.length ?? 1, groupConfigsByCode[plan.codigoProgramaCnof]);
                    return (
                      <div
                        key={plan.codigoProgramaCnof}
                        className={`grid gap-3 rounded-lg border p-3 text-sm transition ${checked ? "border-brand-200 bg-brand-50/70 shadow-sm" : "border-transparent hover:border-ink-200 hover:bg-ink-50"}`}
                      >
                        <div className="grid grid-cols-[1fr_92px] gap-3">
                          <label className="flex gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(event) => togglePlan(plan.codigoProgramaCnof, event.target.checked)}
                              className="mt-1 h-4 w-4 rounded border-ink-300 text-brand-600 focus:ring-brand-500"
                            />
                            <span>
                              <span className="block font-mono text-xs font-semibold text-ink-500">{plan.codigoProgramaCnof}</span>
                              <span className="block font-semibold text-ink-900">{plan.nombrePrograma}</span>
                              <span className="block text-xs text-ink-500">{plan.actividadEconomica}</span>
                            </span>
                          </label>
                          <div>
                            <label className="label text-[10px]">Grupos</label>
                            <input
                              type="number"
                              min={1}
                              max={50}
                              value={groups.length}
                              onChange={(event) => updateGroups(plan.codigoProgramaCnof, event.target.value)}
                              disabled={!checked}
                              className="input mt-1 h-9 px-2 text-center disabled:bg-ink-50 disabled:text-ink-300"
                            />
                          </div>
                        </div>
                        {checked ? (
                          <div className="grid gap-2 pl-6">
                            {groups.map((group, index) => (
                              <div
                                key={`${plan.codigoProgramaCnof}-${index}`}
                                className="grid gap-2 rounded-lg border border-brand-100 bg-white/80 p-2.5 sm:grid-cols-[72px_88px_minmax(0,1fr)] sm:items-center"
                              >
                                <span className="text-xs font-semibold text-ink-700">Grupo {index + 1}</span>
                                <select
                                  value={group.numeroModulo}
                                  onChange={(event) => updateModulo(plan.codigoProgramaCnof, index, event.target.value)}
                                  className="input h-8 px-2 py-1 text-xs"
                                >
                                  {Array.from({ length: maxModulo(plan) }, (_, moduleIndex) => moduleIndex + 1).map((item) => (
                                    <option key={item} value={item}>
                                      M{item}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={group.docenteId}
                                  onChange={(event) => updateDocente(plan.codigoProgramaCnof, index, event.target.value)}
                                  className="input h-8 min-w-0 px-2 py-1 text-xs"
                                >
                                  <option value="">Sin profesor</option>
                                  {docentes.map((docente) => (
                                    <option key={docente.id} value={docente.id}>
                                      {docenteLabel(docente)}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })
                ) : (
                  <p className="rounded-lg border border-dashed border-ink-200 bg-ink-50 p-4 text-center text-sm text-ink-500">Sin resultados</p>
                )}
              </div>
            </fieldset>
          );
        })}
      </div>
    </div>
  );
}
