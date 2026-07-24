import { Rol } from "@prisma/client";

import { PageHeader } from "@/components/page-header";
import { RegionalAnalyticsDashboard } from "@/components/regional-analytics-dashboard";
import { getRegionalDashboardData } from "@/lib/regional-dashboard";
import { requireUser } from "@/lib/session";

export default async function DrelDashboardPage() {
  await requireUser([Rol.ESPECIALISTA_DREL]);
  const dashboardData = await getRegionalDashboardData();

  return (
    <>
      <PageHeader
        title="Dashboard regional"
        description="Explora la actividad regional por UGEL, CETPRO y periodo académico."
      />
      <RegionalAnalyticsDashboard data={dashboardData} />
    </>
  );
}
