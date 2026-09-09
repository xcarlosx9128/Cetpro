import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function BackLink({ href, label = "Volver atrás" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="btn-secondary w-fit">
      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
      {label}
    </Link>
  );
}
