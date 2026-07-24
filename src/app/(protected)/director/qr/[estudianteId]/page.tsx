import { Rol } from "@prisma/client";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { QrPanel } from "@/components/qr-panel";
import { fullName } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type Props = {
  params: Promise<{ estudianteId: string }>;
};

export default async function DirectorQrPage({ params }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const { estudianteId } = await params;

  const estudiante = await prisma.estudiante.findFirst({
    where: { id: estudianteId, cetproId: user.cetproId },
    include: { planEstudio: true }
  });
  if (!estudiante) notFound();

  const base = process.env.APP_PUBLIC_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
  const publicUrl = `${base.replace(/\/$/, "")}/verificar/${estudiante.publicToken}`;

  return (
    <>
      <PageHeader
        title="QR de verificacion"
        description={`${fullName(estudiante)} / ${estudiante.planEstudio.codigoProgramaCnof} - ${estudiante.planEstudio.nombrePrograma}`}
      />
      <QrPanel estudianteId={estudiante.id} publicUrl={publicUrl} />
    </>
  );
}
