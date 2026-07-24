import { EstadoDocumento, TipoDocumento } from "@prisma/client";
import { Download, Filter, Search } from "lucide-react";

import { estadoDocumentoLabels, tipoDocumentoLabels } from "@/lib/format";
import type { getReportOptions, ReportFilters } from "@/lib/reports";

type Options = Awaited<ReturnType<typeof getReportOptions>>;

export function ReportFiltersForm({
  options,
  filters,
  exportHref,
  showUgel = true
}: {
  options: Options;
  filters: ReportFilters;
  exportHref?: string;
  showUgel?: boolean;
}) {
  return (
    <form className="surface mb-6 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="icon-tile h-10 w-10">
          <Filter className="h-4 w-4" />
        </span>
        <div>
          <h2 className="font-bold text-ink-900">Filtros del reporte</h2>
          <p className="mt-0.5 text-sm text-ink-500">Combina criterios para precisar los resultados.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-1">
          <label className="label" htmlFor="report-q">Buscar</label>
          <div className="relative mt-1.5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input id="report-q" name="q" defaultValue={filters.q ?? ""} className="input pl-10" placeholder="Nombre, DNI o documento" />
          </div>
        </div>
        {showUgel ? (
          <div>
            <label className="label" htmlFor="report-ugel">UGEL</label>
            <select id="report-ugel" name="ugelId" defaultValue={filters.ugelId ?? ""} className="input mt-1.5">
              <option value="">Todas las UGEL</option>
              {options.ugeles.map((ugel) => <option key={ugel.id} value={ugel.id}>{ugel.nombre}</option>)}
            </select>
          </div>
        ) : null}
        <div>
          <label className="label" htmlFor="report-cetpro">CETPRO</label>
          <select id="report-cetpro" name="cetproId" defaultValue={filters.cetproId ?? ""} className="input mt-1.5">
            <option value="">Todos los CETPRO</option>
            {options.cetpros.map((cetpro) => <option key={cetpro.id} value={cetpro.id}>{cetpro.nombre}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="report-programa">Plan de estudios</label>
          <select id="report-programa" name="codigoProgramaCnof" defaultValue={filters.codigoProgramaCnof ?? ""} className="input mt-1.5">
            <option value="">Todos los planes</option>
            {options.programas.map((programa) => (
              <option key={programa.codigoProgramaCnof} value={programa.codigoProgramaCnof}>{programa.codigoProgramaCnof} - {programa.nombrePrograma}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="report-periodo">Periodo académico</label>
          <select id="report-periodo" name="periodoAcademicoId" defaultValue={filters.periodoAcademicoId ?? ""} className="input mt-1.5">
            <option value="">Todos los periodos</option>
            {options.periodos.map((periodo) => <option key={periodo.id} value={periodo.id}>{periodo.nombre}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="report-tipo">Tipo de documento</label>
          <select id="report-tipo" name="tipo" defaultValue={filters.tipo ?? ""} className="input mt-1.5">
            <option value="">Todos los tipos</option>
            {Object.values(TipoDocumento).map((tipo) => <option key={tipo} value={tipo}>{tipoDocumentoLabels[tipo]}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="report-estado">Estado</label>
          <select id="report-estado" name="estado" defaultValue={filters.estado ?? ""} className="input mt-1.5">
            <option value="">Todos los estados</option>
            {Object.values(EstadoDocumento).map((estado) => <option key={estado} value={estado}>{estadoDocumentoLabels[estado]}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2 border-t border-ink-100 pt-4 sm:flex-row sm:justify-end">
        <button className="btn-primary w-full sm:w-auto" type="submit">
          <Filter className="h-4 w-4" />
          Aplicar filtros
        </button>
        {exportHref ? (
          <a href={exportHref} className="btn-secondary w-full sm:w-auto">
            <Download className="h-4 w-4" />
            Exportar CSV
          </a>
        ) : null}
      </div>
    </form>
  );
}
