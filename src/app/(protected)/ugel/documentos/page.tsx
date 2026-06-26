import { Rol } from "@prisma/client";

import { PageHeader } from "@/components/page-header";
import { ReportFiltersForm } from "@/components/report-filters";
import { DocumentReportTable } from "@/components/report-tables";
import { getDocumentReport, getReportOptions, normalizeFilters } from "@/lib/reports";
import { requireUser } from "@/lib/session";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function UgelDocumentosPage({ searchParams }: Props) {
  const user = await requireUser([Rol.ESPECIALISTA_UGEL]);
  const filters = normalizeFilters((await searchParams) ?? {});
  const [options, documentos] = await Promise.all([
    getReportOptions(user),
    getDocumentReport(user, filters)
  ]);

  return (
    <>
      <PageHeader title="Documentos" description="Consulta en modo lectura de documentos emitidos por CETPRO de la UGEL." />
      <ReportFiltersForm options={options} filters={filters} showUgel={false} />
      <DocumentReportTable documentos={documentos} />
    </>
  );
}
