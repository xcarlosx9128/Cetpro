import { Rol } from "@prisma/client";

import { CertificationOverview } from "@/components/certification-overview";
import { DashboardCards } from "@/components/dashboard-cards";
import { PageHeader } from "@/components/page-header";
import { getCetproCertificationRows } from "@/lib/certification-summary";
import { getDashboardStats } from "@/lib/stats";
import { requireUser } from "@/lib/session";

export default async function DrelDashboardPage() {
  const user = await requireUser([Rol.ESPECIALISTA_DREL]);
  const [stats, certificationRows] = await Promise.all([
    getDashboardStats(user),
    getCetproCertificationRows()
  ]);

  return (
    <>
      <PageHeader
        title="Dashboard regional"
        description="Consolidado regional de UGEL, CETPRO, estudiantes, certificados y titulos."
      />
      <DashboardCards stats={stats} />
      <CertificationOverview rows={certificationRows} />
    </>
  );
}
