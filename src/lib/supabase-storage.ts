import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export type StorageKind = "photos" | "logos";

const STORAGE_ROUTE_PREFIX = "/api/storage";

let storageClient: SupabaseClient | null = null;

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Falta configurar ${name}.`);
  return value;
}

function getStorageClient() {
  if (storageClient) return storageClient;

  storageClient = createClient(
    requiredEnv("SUPABASE_URL"),
    requiredEnv("SUPABASE_SECRET_KEY"),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    }
  );

  return storageClient;
}

export function bucketForStorageKind(kind: StorageKind) {
  return requiredEnv(kind === "photos" ? "SUPABASE_PHOTOS_BUCKET" : "SUPABASE_LOGOS_BUCKET");
}

export function normalizeStoragePath(value: string) {
  const normalized = value.replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
  const segments = normalized.split("/");
  if (
    !normalized ||
    normalized.includes("\0") ||
    segments.some((segment) => !segment || segment === "." || segment === "..")
  ) {
    throw new Error("Ruta de Storage invalida.");
  }
  return segments.join("/");
}

export function storageObjectUrl(kind: StorageKind, objectPath: string) {
  const normalized = normalizeStoragePath(objectPath);
  const encodedPath = normalized.split("/").map(encodeURIComponent).join("/");
  return `${STORAGE_ROUTE_PREFIX}/${kind}/${encodedPath}`;
}

export function parseStorageObjectUrl(value: string | null | undefined) {
  if (!value || value.includes("?") || value.includes("#")) return null;
  const match = value.match(/^\/api\/storage\/(photos|logos)\/(.+)$/);
  if (!match) return null;

  try {
    const objectPath = match[2].split("/").map(decodeURIComponent).join("/");
    return {
      kind: match[1] as StorageKind,
      objectPath: normalizeStoragePath(objectPath)
    };
  } catch {
    return null;
  }
}

export async function uploadStorageObject(
  kind: StorageKind,
  objectPath: string,
  bytes: Buffer,
  contentType: string,
  upsert = false
) {
  const normalized = normalizeStoragePath(objectPath);
  const { error } = await getStorageClient()
    .storage
    .from(bucketForStorageKind(kind))
    .upload(normalized, bytes, {
      contentType,
      cacheControl: "3600",
      upsert
    });

  if (error) throw new Error(`No se pudo subir el archivo a Supabase Storage: ${error.message}`);
  return storageObjectUrl(kind, normalized);
}

export async function downloadStorageObject(kind: StorageKind, objectPath: string) {
  const normalized = normalizeStoragePath(objectPath);
  const { data, error } = await getStorageClient()
    .storage
    .from(bucketForStorageKind(kind))
    .download(normalized);

  if (error) throw new Error(`No se pudo descargar el archivo de Supabase Storage: ${error.message}`);
  return {
    bytes: Buffer.from(await data.arrayBuffer()),
    contentType: data.type || "application/octet-stream"
  };
}
