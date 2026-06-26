import { prisma } from "@/lib/prisma";
import type { CurrentUser } from "@/lib/session";

export async function audit(user: CurrentUser, input: {
  accion: string;
  tablaAfectada: string;
  registroId: string;
  detalle?: unknown;
}) {
  await prisma.auditoria.create({
    data: {
      usuarioId: user.id,
      accion: input.accion,
      tablaAfectada: input.tablaAfectada,
      registroId: input.registroId,
      detalle:
        typeof input.detalle === "string"
          ? input.detalle
          : JSON.stringify(input.detalle ?? {})
    }
  });
}
