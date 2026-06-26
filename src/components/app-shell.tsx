import { Rol } from "@prisma/client";
import {
  BarChart3,
  Building2,
  FileCheck2,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  QrCode,
  School,
  ScrollText,
  ShieldCheck,
  UserCog,
  UsersRound
} from "lucide-react";
import Link from "next/link";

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
    { href: "/director/cetpro", label: "Mi CETPRO", icon: School },
    { href: "/director/programas", label: "Programas", icon: GraduationCap },
    { href: "/director/estudiantes", label: "Estudiantes", icon: UsersRound },
    { href: "/director/documentos", label: "Certificaciones", icon: FileCheck2 }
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
    <div className="min-h-screen bg-ink-50">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-ink-100 bg-white px-4 py-5 lg:flex lg:flex-col">
        <Link href="/" className="flex items-center gap-3 px-2">
          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-brand-600 text-white">
            <QrCode className="h-6 w-6" />
          </span>
          <span>
            <span className="block text-base font-bold text-ink-900">CETPRO QR</span>
            <span className="block text-xs text-ink-500">DREL / UGEL / CETPRO</span>
          </span>
        </Link>

        <nav className="mt-8 space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-ink-700 transition hover:bg-brand-50 hover:text-brand-700"
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 rounded-lg border border-ink-100 bg-ink-50 p-3">
          <div>
            <p className="text-sm font-semibold text-ink-900">{user.nombres}</p>
            <p className="text-xs text-ink-500">{roleLabels[user.rol]}</p>
          </div>
          <SignOutButton />
        </div>
      </aside>

      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 border-b border-ink-100 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-2 font-bold text-ink-900">
              <QrCode className="h-5 w-5 text-brand-600" />
              CETPRO QR
            </Link>
            <span className="rounded-md bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">
              {roleLabels[user.rol]}
            </span>
          </div>
          <nav className="mt-3 flex gap-2 overflow-x-auto pb-1">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-md border border-ink-100 bg-white px-3 py-2 text-xs font-semibold text-ink-700"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
