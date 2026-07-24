import { cetproScope, estudianteScope } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import {
  downloadStorageObject,
  normalizeStoragePath,
  storageObjectUrl,
  type StorageKind
} from "@/lib/supabase-storage";

type RouteContext = {
  params: Promise<{ kind: string; path: string[] }>;
};

function isStorageKind(value: string): value is StorageKind {
  return value === "photos" || value === "logos";
}

function fallbackContentType(objectPath: string) {
  const extension = objectPath.split(".").at(-1)?.toLowerCase();
  if (extension === "jpg" || extension === "jpeg") return "image/jpeg";
  if (extension === "png") return "image/png";
  if (extension === "webp") return "image/webp";
  return "application/octet-stream";
}

export async function GET(_request: Request, context: RouteContext) {
  const user = await getCurrentUser();
  if (!user) return new Response("No autorizado", { status: 401 });

  const params = await context.params;
  if (!isStorageKind(params.kind) || !Array.isArray(params.path) || params.path.length === 0) {
    return new Response("No encontrado", { status: 404 });
  }

  let objectPath: string;
  try {
    objectPath = normalizeStoragePath(params.path.join("/"));
  } catch {
    return new Response("No encontrado", { status: 404 });
  }

  const imageUrl = storageObjectUrl(params.kind, objectPath);
  const canAccess = params.kind === "photos"
    ? await prisma.estudiante.count({
        where: {
          ...estudianteScope(user),
          fotoUrl: imageUrl
        }
      })
    : await prisma.cetpro.count({
        where: {
          ...cetproScope(user),
          logoUrl: imageUrl
        }
      });

  if (!canAccess) return new Response("No encontrado", { status: 404 });

  try {
    const file = await downloadStorageObject(params.kind, objectPath);
    return new Response(new Uint8Array(file.bytes), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": file.contentType === "application/octet-stream"
          ? fallbackContentType(objectPath)
          : file.contentType,
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}
