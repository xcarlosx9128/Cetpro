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
      programaEstudio: true,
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
        <section className="rounded-lg border border-ink-100 bg-white p-6 text-center shadow-soft">
          <QrCode className="mx-auto h-12 w-12 text-ink-300" />
          <h1 className="mt-4 text-2xl font-bold text-ink-900">Codigo no encontrado</h1>
          <p className="mt-2 text-sm text-ink-500">El enlace de verificacion no existe o ya no esta disponible.</p>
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
