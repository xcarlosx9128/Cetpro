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
    <div className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-normal text-ink-900">{moneylessNumber(value)}</p>
        </div>
        <span className={`flex h-11 w-11 items-center justify-center rounded-md ${toneClasses[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </div>
  );
}
