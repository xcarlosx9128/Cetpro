import QRCode from "qrcode";
import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

type Context = {
  params: Promise<{ publicToken: string }>;
};

function getBaseUrl(request: Request) {
  const requestUrl = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") ?? requestUrl.protocol.replace(/:$/, "");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? requestUrl.host;
  return `${proto}://${host}`;
}

export async function GET(request: Request, context: Context) {
  const { publicToken } = await context.params;

  const estudiante = await prisma.estudiante.findUnique({
    where: { publicToken },
    select: { estado: true }
  });

  if (!estudiante?.estado) {
    return NextResponse.json({ message: "No encontrado" }, { status: 404 });
  }

  const url = `${getBaseUrl(request).replace(/\/$/, "")}/verificar/${publicToken}`;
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
      "Content-Disposition": `inline; filename="qr-${publicToken}.png"`,
      "Cache-Control": "no-store"
    }
  });
}
