import { EstadoDocumento, TipoDocumento } from "@prisma/client";
import { Download, Filter } from "lucide-react";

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
    <form className="mb-4 grid gap-2 rounded-lg border border-ink-100 bg-white p-4 shadow-soft md:grid-cols-3 xl:grid-cols-6">
      <input name="q" defaultValue={filters.q ?? ""} className="input" placeholder="Buscar" />
      {showUgel ? (
        <select name="ugelId" defaultValue={filters.ugelId ?? ""} className="input">
          <option value="">Todas las UGEL</option>
          {options.ugeles.map((ugel) => <option key={ugel.id} value={ugel.id}>{ugel.nombre}</option>)}
        </select>
      ) : null}
      <select name="cetproId" defaultValue={filters.cetproId ?? ""} className="input">
        <option value="">Todos los CETPRO</option>
        {options.cetpros.map((cetpro) => <option key={cetpro.id} value={cetpro.id}>{cetpro.nombre}</option>)}
      </select>
      <select name="programaEstudioId" defaultValue={filters.programaEstudioId ?? ""} className="input">
        <option value="">Todos los programas</option>
        {options.programas.map((programa) => <option key={programa.id} value={programa.id}>{programa.nombre}</option>)}
      </select>
      <select name="periodoAcademicoId" defaultValue={filters.periodoAcademicoId ?? ""} className="input">
        <option value="">Todos los periodos</option>
        {options.periodos.map((periodo) => <option key={periodo.id} value={periodo.id}>{periodo.nombre}</option>)}
      </select>
      <select name="tipo" defaultValue={filters.tipo ?? ""} className="input">
        <option value="">Todos los tipos</option>
        {Object.values(TipoDocumento).map((tipo) => <option key={tipo} value={tipo}>{tipoDocumentoLabels[tipo]}</option>)}
      </select>
      <select name="estado" defaultValue={filters.estado ?? ""} className="input">
        <option value="">Todos los estados</option>
        {Object.values(EstadoDocumento).map((estado) => <option key={estado} value={estado}>{estadoDocumentoLabels[estado]}</option>)}
      </select>
      <div className="flex gap-2 xl:col-span-6">
        <button className="btn-secondary" type="submit">
          <Filter className="h-4 w-4" />
          Filtrar
        </button>
        {exportHref ? (
          <a href={exportHref} className="btn-primary">
            <Download className="h-4 w-4" />
            CSV
          </a>
        ) : null}
      </div>
    </form>
  );
}
