import { Rol } from "@prisma/client";

import { DashboardCards } from "@/components/dashboard-cards";
import { PageHeader } from "@/components/page-header";
import { getDashboardStats } from "@/lib/stats";
import { requireUser } from "@/lib/session";

export default async function AdminDashboardPage() {
  const user = await requireUser([Rol.ADMINISTRADOR]);
  const stats = await getDashboardStats(user);

  return (
    <>
      <PageHeader
        title="Dashboard general"
        description="Vista consolidada de UGEL, CETPRO, estudiantes, certificados y titulos registrados."
      />
      <DashboardCards stats={stats} />
    </>
  );
}
