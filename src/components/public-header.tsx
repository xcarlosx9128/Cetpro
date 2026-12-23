import { ArrowLeft, LogIn } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { APP_NAME } from "@/lib/branding";

export function PublicHeader({ login = false }: { login?: boolean }) {
  const ActionIcon = login ? ArrowLeft : LogIn;
  const actionLabel = login ? "Volver al inicio" : "Acceso institucional";

  return (
    <header className="relative z-10 shrink-0 border-b-2 border-brand-600 bg-[#f7f7f7]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="-ml-3 flex min-w-0 items-center rounded-md sm:-ml-6">
          <Image
            src="/images/drel-loreto.jpg"
            alt="Dirección Regional de Educación de Loreto"
            width={1600}
            height={708}
            sizes="(min-width: 640px) 236px, (min-width: 375px) 164px, 134px"
            className="h-auto w-[134px] shrink-0 min-[375px]:w-[164px] sm:w-[236px]"
            priority
          />
          <span className="border-l border-ink-300 pl-2 min-[375px]:pl-3 sm:pl-5">
            <span className="eyebrow mb-1 hidden sm:block">{login ? "Acceso institucional" : "Verificación pública"}</span>
            <span className="block whitespace-nowrap text-sm font-extrabold tracking-tight text-ink-900 min-[375px]:text-base sm:text-2xl">{APP_NAME}</span>
          </span>
        </Link>
        <Link href={login ? "/" : "/login"} aria-label={actionLabel} className="btn-primary shrink-0 px-3 sm:px-4">
          <ActionIcon className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{actionLabel}</span>
        </Link>
      </div>
    </header>
  );
}
