import { Rol } from "@prisma/client";

import { PageHeader } from "@/components/page-header";
import { ReportFiltersForm } from "@/components/report-filters";
import { StudentReportTable } from "@/components/report-tables";
import { getReportOptions, getStudentReport, normalizeFilters } from "@/lib/reports";
import { requireUser } from "@/lib/session";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function UgelEstudiantesPage({ searchParams }: Props) {
  const user = await requireUser([Rol.ESPECIALISTA_UGEL]);
  const filters = normalizeFilters((await searchParams) ?? {});
  const [options, estudiantes] = await Promise.all([
    getReportOptions(user),
    getStudentReport(user, filters)
  ]);

  return (
    <>
      <PageHeader title="Estudiantes" description="Consulta de estudiantes registrados en CETPRO de la UGEL." />
      <ReportFiltersForm options={options} filters={filters} showUgel={false} />
      <StudentReportTable estudiantes={estudiantes} />
    </>
  );
}
