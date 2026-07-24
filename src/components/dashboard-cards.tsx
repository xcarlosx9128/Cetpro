import { Award, Building2, FileCheck2, FileClock, GraduationCap, UsersRound } from "lucide-react";

import { StatCard } from "@/components/stat-card";

export function DashboardCards({
  stats,
  validatedLabel = "Documentos validados",
  pendingLabel = "Documentos pendientes"
}: {
  stats: {
    totalCetpro: number;
    totalEstudiantes: number;
    totalCertificados: number;
    totalTitulos: number;
    documentosValidados: number;
    documentosPendientes: number;
  };
  validatedLabel?: string;
  pendingLabel?: string;
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <StatCard label="Total CETPRO" value={stats.totalCetpro} icon={Building2} />
      <StatCard label="Estudiantes" value={stats.totalEstudiantes} icon={UsersRound} tone="blue" />
      <StatCard label="Certificados" value={stats.totalCertificados} icon={FileCheck2} />
      <StatCard label="Titulos" value={stats.totalTitulos} icon={Award} tone="blue" />
      <StatCard label={validatedLabel} value={stats.documentosValidados} icon={GraduationCap} />
      <StatCard label={pendingLabel} value={stats.documentosPendientes} icon={FileClock} tone="amber" />
    </div>
  );
}
