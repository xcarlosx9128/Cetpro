import type { LucideIcon } from "lucide-react";

import { moneylessNumber } from "@/lib/format";

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "brand"
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone?: "brand" | "blue" | "amber" | "red";
}) {
  const toneClasses = {
    brand: "bg-brand-50 text-brand-700",
    blue: "bg-sky-50 text-sky-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700"
  };

  return (
    <div className="group relative overflow-hidden rounded-xl border border-ink-200 bg-white p-5 shadow-card transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-soft">
      <span className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-brand-400 via-brand-500 to-transparent opacity-70" />
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold leading-5 text-ink-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-ink-900">{moneylessNumber(value)}</p>
        </div>
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ring-current/10 transition-transform duration-200 group-hover:scale-105 ${toneClasses[tone]}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
    </div>
  );
}
