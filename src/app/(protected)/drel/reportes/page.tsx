import { Rol } from "@prisma/client";

import { PageHeader } from "@/components/page-header";
import { ReportFiltersForm } from "@/components/report-filters";
import { DocumentReportTable } from "@/components/report-tables";
import { getDocumentReport, getReportOptions, normalizeFilters } from "@/lib/reports";
import { requireUser } from "@/lib/session";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function exportHref(filters: ReturnType<typeof normalizeFilters>) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  return `/api/export/documentos?${params.toString()}`;
}

export default async function DrelReportesPage({ searchParams }: Props) {
  const user = await requireUser([Rol.ESPECIALISTA_DREL]);
  const filters = normalizeFilters((await searchParams) ?? {});
  const [options, documentos] = await Promise.all([
    getReportOptions(user),
    getDocumentReport(user, filters)
  ]);

  return (
    <>
      <PageHeader title="Reportes regionales" description="Filtros por UGEL, CETPRO, programa, periodo, tipo y estado." />
      <ReportFiltersForm options={options} filters={filters} exportHref={exportHref(filters)} />
      <DocumentReportTable documentos={documentos} />
    </>
  );
}
