import { Rol } from "@prisma/client";
import { Plus, QrCode } from "lucide-react";
import Link from "next/link";

import { CertificationWindowAlert } from "@/components/certification-window-alert";
import { DashboardCards } from "@/components/dashboard-cards";
import { PageHeader } from "@/components/page-header";
import { isCertificationWindowActive } from "@/lib/periodos";
import { prisma } from "@/lib/prisma";
import { getDashboardStats } from "@/lib/stats";
import { requireUser } from "@/lib/session";

export default async function DirectorDashboardPage() {
  const user = await requireUser([Rol.DIRECTOR]);
  const [stats, periodos] = await Promise.all([
    getDashboardStats(user),
    prisma.periodoAcademico.findMany({
      where: { estado: true },
      orderBy: { fechaFin: "desc" }
    })
  ]);
  const periodosActivos = periodos.filter(isCertificationWindowActive);

  return (
    <>
      <PageHeader
        title="Dashboard del CETPRO"
        description="Indicadores operativos filtrados automaticamente al CETPRO del director."
        action={
          <>
            <Link href="/director/estudiantes/nuevo" className="btn-primary">
              <Plus className="h-4 w-4" />
              Estudiante
            </Link>
            <Link href="/director/documentos" className="btn-secondary">
              <QrCode className="h-4 w-4" />
              Certificaciones
            </Link>
          </>
        }
      />
      <DashboardCards
        stats={stats}
        validatedLabel="Certificaciones validadas"
        pendingLabel="Certificaciones pendientes"
      />
      <div className="mt-5">
        <CertificationWindowAlert periodos={periodosActivos} />
      </div>
    </>
  );
}
