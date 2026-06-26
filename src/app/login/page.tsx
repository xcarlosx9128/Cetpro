import { QrCode } from "lucide-react";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/login-form";
import { pathForRole } from "@/lib/routes";
import { getCurrentUser } from "@/lib/session";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(pathForRole(user.rol));
  const showDemoCredentials = process.env.NODE_ENV !== "production";

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink-50 px-4 py-10">
      <section className="w-full max-w-md rounded-lg border border-ink-100 bg-white p-6 shadow-soft">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-md bg-brand-600 text-white">
            <QrCode className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-ink-900">CETPRO QR</h1>
            <p className="text-sm text-ink-500">Acceso institucional</p>
          </div>
        </div>
        <LoginForm />
        {showDemoCredentials ? (
          <div className="mt-5 rounded-md bg-ink-50 p-3 text-xs leading-5 text-ink-500">
            Admin demo: admin@drel.gob.pe / Admin123!
          </div>
        ) : null}
      </section>
    </main>
  );
}
