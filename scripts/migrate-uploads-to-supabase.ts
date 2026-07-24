import { PrismaClient } from "@prisma/client";
import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { loadEnvFile } from "node:process";

import {
  downloadStorageObject,
  storageObjectUrl,
  uploadStorageObject,
  type StorageKind
} from "../src/lib/supabase-storage";

loadEnvFile();

const prisma = new PrismaClient();

function sha256(bytes: Buffer) {
  return createHash("sha256").update(bytes).digest("hex");
}

function contentType(filePath: string) {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === ".jpg" || extension === ".jpeg") return "image/jpeg";
  if (extension === ".png") return "image/png";
  if (extension === ".webp") return "image/webp";
  return "application/octet-stream";
}

async function listFiles(folder: string): Promise<string[]> {
  let entries;
  try {
    entries = await fs.readdir(folder, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }

  const nested = await Promise.all(entries.map((entry) => {
    const entryPath = path.join(folder, entry.name);
    return entry.isDirectory() ? listFiles(entryPath) : Promise.resolve(entry.isFile() ? [entryPath] : []);
  }));
  return nested.flat();
}

async function migrateFolder(kind: StorageKind, uploadFolder: "estudiantes" | "cetpros") {
  const root = path.resolve(process.cwd(), "public", "uploads", uploadFolder);
  const files = await listFiles(root);
  let updatedReferences = 0;

  for (const filePath of files) {
    const objectPath = path.relative(root, filePath).split(path.sep).join("/");
    const bytes = await fs.readFile(filePath);
    const newUrl = await uploadStorageObject(kind, objectPath, bytes, contentType(filePath), true);
    const remote = await downloadStorageObject(kind, objectPath);
    if (sha256(remote.bytes) !== sha256(bytes)) {
      throw new Error(`La verificacion del archivo subido fallo: ${objectPath}`);
    }
    const oldUrl = `/uploads/${uploadFolder}/${objectPath}`;

    if (kind === "photos") {
      const result = await prisma.estudiante.updateMany({
        where: { fotoUrl: oldUrl },
        data: { fotoUrl: storageObjectUrl(kind, objectPath) }
      });
      updatedReferences += result.count;
    } else {
      const result = await prisma.cetpro.updateMany({
        where: { logoUrl: oldUrl },
        data: { logoUrl: storageObjectUrl(kind, objectPath) }
      });
      updatedReferences += result.count;
    }

    console.log(`${kind}: ${objectPath} -> ${newUrl}`);
  }

  return { files: files.length, updatedReferences };
}

async function main() {
  const photos = await migrateFolder("photos", "estudiantes");
  const logos = await migrateFolder("logos", "cetpros");
  console.log(JSON.stringify({ photos, logos }));
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
