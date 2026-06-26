import { Rol } from "@prisma/client";

import { PageHeader } from "@/components/page-header";
import { ReportFiltersForm } from "@/components/report-filters";
import { DocumentReportTable } from "@/components/report-tables";
import { getDocumentReport, getReportOptions, normalizeFilters } from "@/lib/reports";
import { requireUser } from "@/lib/session";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function DrelDocumentosPage({ searchParams }: Props) {
  const user = await requireUser([Rol.ESPECIALISTA_DREL]);
  const filters = normalizeFilters((await searchParams) ?? {});
  const [options, documentos] = await Promise.all([
    getReportOptions(user),
    getDocumentReport(user, filters)
  ]);

  return (
    <>
      <PageHeader title="Documentos regionales" description="Consulta consolidada de certificados y titulos." />
      <ReportFiltersForm options={options} filters={filters} />
      <DocumentReportTable documentos={documentos} />
    </>
  );
}
