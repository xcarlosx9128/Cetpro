import { Rol } from "@prisma/client";
import { notFound } from "next/navigation";
import { NextResponse } from "next/server";

import { renderCertificadoModularDocx } from "@/lib/certificado-modular-docx";
import { requireUser } from "@/lib/session";

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const { id } = await params;
  const { buffer, fileName } = await renderCertificadoModularDocx(id, user.cetproId);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store, max-age=0"
    }
  });
}
