import { Rol } from "@prisma/client";

import { DashboardCards } from "@/components/dashboard-cards";
import { PageHeader } from "@/components/page-header";
import { getDashboardStats } from "@/lib/stats";
import { requireUser } from "@/lib/session";

export default async function DrelDashboardPage() {
  const user = await requireUser([Rol.ESPECIALISTA_DREL]);
  const stats = await getDashboardStats(user);

  return (
    <>
      <PageHeader
        title="Dashboard regional"
        description="Consolidado regional de UGEL, CETPRO, estudiantes, certificados y titulos."
      />
      <DashboardCards stats={stats} />
    </>
  );
}
