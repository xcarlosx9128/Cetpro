import { Rol } from "@prisma/client";
import QRCode from "qrcode";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

type Context = {
  params: Promise<{ estudianteId: string }>;
};

export async function GET(_request: Request, context: Context) {
  const user = await requireUser([Rol.DIRECTOR]);
  const { estudianteId } = await context.params;

  const estudiante = await prisma.estudiante.findFirst({
    where: {
      id: estudianteId,
      cetproId: user.cetproId ?? "__sin_acceso__"
    },
    select: { publicToken: true }
  });

  if (!estudiante) {
    return NextResponse.json({ message: "No encontrado" }, { status: 404 });
  }

  const base = process.env.APP_PUBLIC_URL || process.env.NEXTAUTH_URL || "http://localhost:3000";
  const url = `${base.replace(/\/$/, "")}/verificar/${estudiante.publicToken}`;
  const buffer = await QRCode.toBuffer(url, {
    type: "png",
    width: 800,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#162033",
      light: "#ffffff"
    }
  });

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": `inline; filename="qr-${estudiante.publicToken}.png"`,
      "Cache-Control": "private, max-age=60"
    }
  });
}
