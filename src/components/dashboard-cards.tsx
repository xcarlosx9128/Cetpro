import { Award, Building2, FileCheck2, UsersRound } from "lucide-react";

import { StatCard } from "@/components/stat-card";

export function DashboardCards({ stats }: {
  stats: {
    totalCetpro: number;
    totalEstudiantes: number;
    totalCertificados: number;
    totalTitulos: number;
  };
}) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Total CETPRO" value={stats.totalCetpro} icon={Building2} />
      <StatCard label="Estudiantes" value={stats.totalEstudiantes} icon={UsersRound} tone="blue" />
      <StatCard label="Certificados" value={stats.totalCertificados} icon={FileCheck2} />
      <StatCard label="Titulos" value={stats.totalTitulos} icon={Award} tone="blue" />
    </div>
  );
}
