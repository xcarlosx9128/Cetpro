import { Rol } from "@prisma/client";
import {
  BarChart3,
  Building2,
  CalendarRange,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  QrCode,
  School,
  ScrollText,
  ShieldCheck,
  UserCog,
  UserCheck,
  UsersRound
} from "lucide-react";
import Link from "next/link";

import { ActionFeedback } from "@/components/action-feedback";
import { ActiveNavLink } from "@/components/active-nav-link";
import { APP_NAME } from "@/lib/branding";
import { roleLabels } from "@/lib/format";
import type { CurrentUser } from "@/lib/session";
import { SignOutButton } from "@/components/sign-out-button";

const nav = {
  ADMINISTRADOR: [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/ugel", label: "UGEL", icon: Building2 },
    { href: "/admin/cetpros", label: "CETPRO", icon: School },
    { href: "/admin/usuarios", label: "Usuarios", icon: UserCog },
    { href: "/admin/periodos", label: "Periodos", icon: ListChecks },
    { href: "/admin/auditoria", label: "Auditoria", icon: ShieldCheck }
  ],
  DIRECTOR: [
    { href: "/director/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/director/ciclos", label: "Ciclo academico", icon: CalendarRange },
    { href: "/director/cetpro", label: "Mi CETPRO", icon: School },
    { href: "/director/programas", label: "Plan de estudios", icon: GraduationCap },
    { href: "/director/profesores", label: "Profesores", icon: UserCog },
    { href: "/director/estudiantes", label: "Estudiantes", icon: UsersRound },
    { href: "/director/matriculas", label: "Validar matriculas", icon: UserCheck },
    { href: "/director/certificados-modulares", label: "Cert. modulares", icon: FileCheck2 },
    { href: "/director/documentos", label: "Titulos", icon: FileCheck2 }
  ],
  DOCENTE: [
    { href: "/docente/dashboard", label: "Dashboard", icon: LayoutDashboard }
  ],
  ESPECIALISTA_UGEL: [
    { href: "/ugel/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/ugel/cetpros", label: "CETPRO", icon: School },
    { href: "/ugel/reportes", label: "Reportes", icon: BarChart3 },
    { href: "/ugel/estudiantes", label: "Estudiantes", icon: UsersRound },
    { href: "/ugel/documentos", label: "Documentos", icon: FileCheck2 }
  ],
  ESPECIALISTA_DREL: [
    { href: "/drel/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/drel/linea-base", label: "Linea base", icon: ScrollText },
    { href: "/drel/reportes", label: "Reportes", icon: BarChart3 },
    { href: "/drel/ugel", label: "UGEL", icon: Building2 },
    { href: "/drel/cetpros", label: "CETPRO", icon: School },
    { href: "/drel/documentos", label: "Documentos", icon: FileCheck2 }
  ]
} satisfies Record<Rol, Array<{ href: string; label: string; icon: typeof LayoutDashboard }>>;

export function AppShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  const items = nav[user.rol];

  return (
    <div className="min-h-screen bg-ink-50/80">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-white/10 bg-ink-950 px-4 py-5 text-white shadow-[8px_0_32px_rgba(15,23,42,0.12)] lg:flex lg:flex-col">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-3 rounded-xl px-2 py-1.5"
          aria-label={`Ir al inicio de ${APP_NAME}`}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-lg shadow-brand-950/25 ring-1 ring-inset ring-white/20 transition duration-200 motion-safe:group-hover:scale-[1.03]">
            <QrCode className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-bold tracking-tight text-white">{APP_NAME}</span>
            <span className="block truncate text-xs font-medium text-ink-400">Certificados y títulos</span>
          </span>
        </Link>

        <nav
          className="mt-7 min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain pr-1"
          aria-label="Navegacion principal"
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <ActiveNavLink key={item.href} href={item.href} variant="desktop">
                <Icon className="h-[18px] w-[18px] shrink-0 opacity-80 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                <span>{item.label}</span>
              </ActiveNavLink>
            );
          })}
        </nav>

        <div className="mt-5 shrink-0 space-y-3 rounded-xl border border-white/10 bg-white/[0.055] p-3.5 shadow-inner shadow-black/10">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-500/20 text-sm font-bold text-brand-200 ring-1 ring-inset ring-brand-400/20" aria-hidden="true">
              {user.nombres.trim().slice(0, 1).toUpperCase() || "U"}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white" title={user.nombres}>{user.nombres}</p>
              <p className="truncate text-xs text-ink-400">{roleLabels[user.rol]}</p>
            </div>
          </div>
          <SignOutButton />
        </div>
      </aside>

      <div className="min-w-0 lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-ink-200/80 bg-white/90 px-4 py-3 shadow-[0_1px_12px_rgba(15,23,42,0.06)] backdrop-blur-xl sm:px-6 lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex min-w-0 items-center gap-2.5 font-bold tracking-tight text-ink-900">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm shadow-brand-900/15">
                <QrCode className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="truncate">{APP_NAME}</span>
            </Link>
            <span className="shrink-0 rounded-full border border-brand-100 bg-brand-50 px-2.5 py-1 text-[0.6875rem] font-bold text-brand-800 shadow-sm">
              {roleLabels[user.rol]}
            </span>
          </div>
          <div className="relative mt-3">
            <nav
              className="flex gap-2 overflow-x-auto pb-1 pr-7 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              aria-label="Navegacion principal"
            >
              {items.map((item) => (
                <ActiveNavLink key={item.href} href={item.href} variant="mobile">
                  {item.label}
                </ActiveNavLink>
              ))}
            </nav>
            <span className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white/95 to-transparent" aria-hidden="true" />
          </div>
        </header>

        <main className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          <ActionFeedback />
          {children}
        </main>
      </div>
    </div>
  );
}
