import { EstadoDocumento } from "@prisma/client";
import { QrCode } from "lucide-react";
import Link from "next/link";

import { PublicStudentResult, PublicVerificationShell } from "@/components/public-verification";
import { prisma } from "@/lib/prisma";

type Props = {
  params: Promise<{ publicToken: string }>;
};

export default async function VerificarPage({ params }: Props) {
  const { publicToken } = await params;
  const estudiante = await prisma.estudiante.findUnique({
    where: { publicToken },
    include: {
      cetpro: { include: { ugel: true } },
      planEstudio: { include: { nivelFormacion: true } },
      documentos: {
        where: { estado: EstadoDocumento.VALIDADO },
        include: { cetpro: true },
        orderBy: { fechaEmision: "desc" }
      }
    }
  });

  if (!estudiante) {
    return (
      <PublicVerificationShell>
        <section className="surface px-6 py-10 text-center sm:px-8 sm:py-12">
          <span className="icon-tile mx-auto h-14 w-14 bg-ink-50 text-ink-400 ring-ink-200">
            <QrCode className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="eyebrow mt-5">Verificación pública</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink-900">Código no encontrado</h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-ink-600">
            El enlace de verificación no existe o ya no está disponible.
          </p>
          <Link href="/login" className="btn-secondary mt-5">Acceso institucional</Link>
        </section>
      </PublicVerificationShell>
    );
  }

  return (
    <PublicVerificationShell searchDni={estudiante.dni}>
      <PublicStudentResult estudiante={estudiante} />
    </PublicVerificationShell>
  );
}
