import { promises as fs } from "fs";
import path from "path";

import { inspectDocxImage, type DocxImage } from "@/lib/docx-template";
import { downloadStorageObject, parseStorageObjectUrl, type StorageKind } from "@/lib/supabase-storage";

const STUDENT_UPLOAD_PREFIX = "/uploads/estudiantes/";
const CETPRO_LOGO_UPLOAD_PREFIX = "/uploads/cetpros/";
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function isInside(parent: string, candidate: string) {
  const relative = path.relative(parent, candidate);
  return relative.length > 0 && relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

async function readLocalUploadedImage(
  imageUrl: string | null | undefined,
  uploadPrefix: string,
  uploadFolder: string
): Promise<DocxImage | null> {
  if (!imageUrl || !imageUrl.startsWith(uploadPrefix) || imageUrl.includes("?") || imageUrl.includes("#")) {
    return null;
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(imageUrl);
  } catch {
    return null;
  }

  if (!decodedPath.startsWith(uploadPrefix) || decodedPath.includes("\\") || decodedPath.includes("\0")) {
    return null;
  }

  const relativeUrl = decodedPath.slice(uploadPrefix.length);
  const segments = relativeUrl.split("/");
  if (!relativeUrl || segments.some((segment) => !segment || segment === "." || segment === "..")) return null;

  const uploadsRoot = path.resolve(process.cwd(), "public", "uploads", uploadFolder);
  const candidate = path.resolve(uploadsRoot, ...segments);
  if (!isInside(uploadsRoot, candidate)) return null;

  try {
    const [realRoot, realCandidate] = await Promise.all([fs.realpath(uploadsRoot), fs.realpath(candidate)]);
    if (!isInside(realRoot, realCandidate)) return null;

    const stats = await fs.stat(realCandidate);
    if (!stats.isFile() || stats.size <= 0 || stats.size > MAX_IMAGE_BYTES) return null;

    return inspectDocxImage(await fs.readFile(realCandidate));
  } catch {
    return null;
  }
}

async function readUploadedImage(
  imageUrl: string | null | undefined,
  kind: StorageKind,
  localPrefix: string,
  localFolder: string
) {
  const stored = parseStorageObjectUrl(imageUrl);
  if (stored?.kind === kind) {
    try {
      const file = await downloadStorageObject(stored.kind, stored.objectPath);
      if (file.bytes.length <= 0 || file.bytes.length > MAX_IMAGE_BYTES) return null;
      return inspectDocxImage(file.bytes);
    } catch {
      return null;
    }
  }

  return readLocalUploadedImage(imageUrl, localPrefix, localFolder);
}

export function readStudentPhoto(fotoUrl: string | null | undefined) {
  return readUploadedImage(fotoUrl, "photos", STUDENT_UPLOAD_PREFIX, "estudiantes");
}

export function readCetproLogo(logoUrl: string | null | undefined) {
  return readUploadedImage(logoUrl, "logos", CETPRO_LOGO_UPLOAD_PREFIX, "cetpros");
}
