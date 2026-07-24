import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { loadEnvConfig } from "@next/env";
import { PrismaClient } from "@prisma/client";
import * as XLSX from "xlsx";

loadEnvConfig(process.cwd());

const prisma = new PrismaClient();

type UgelConfig = {
  nombre: string;
  provincia: string;
  aliases?: readonly string[];
};

type DirectorioRecord = {
  codigoModular: string;
  nombre: string;
  direccion: string;
  distrito: string;
  ugel: UgelConfig;
};

const ugelPorHoja: Record<string, UgelConfig> = {
  "UGEL MAYNAS": {
    nombre: "UGEL Maynas",
    provincia: "Maynas"
  },
  "UGEL CONTAMANA": {
    nombre: "UGEL Ucayali - Contamana",
    provincia: "Ucayali"
  },
  "UGEL REQUENA": {
    nombre: "UGEL Requena",
    provincia: "Requena"
  },
  "UGEL YURIMAGUAS": {
    nombre: "UGEL Alto Amazonas - Yurimaguas",
    provincia: "Alto Amazonas"
  },
  "UGEL DATEM DEL MARAÑON": {
    nombre: "UGEL Datem del Marañón - San Lorenzo",
    provincia: "Datem del Marañón",
    aliases: ["UGEL Datem del Marañón"]
  },
  "UGEL RAMON CASTILLA": {
    nombre: "UGEL Mariscal Ramón Castilla - Caballococha",
    provincia: "Mariscal Ramón Castilla",
    aliases: ["UGEL Ramón Castilla - Caballococha"]
  },
  "UGEL NAUTA": {
    nombre: "UGEL Loreto - Nauta",
    provincia: "Loreto"
  },
  "UGEL PUTUMAYO": {
    nombre: "UGEL Putumayo - El Estrecho",
    provincia: "Putumayo",
    aliases: ["UGEL Putumayo"]
  }
};

// Conserva los IDs y todas las relaciones de los registros que inicialmente
// se cargaron con códigos provisionales LOR-CET-xxx.
const codigoProvisionalPorCodigoOficial: Record<string, string> = {
  "1527563": "LOR-CET-001",
  "0573329": "LOR-CET-002",
  "1148444": "LOR-CET-003",
  "1262575": "LOR-CET-004",
  "0547869": "LOR-CET-005",
  "1527191": "LOR-CET-006",
  "1148576": "LOR-CET-007",
  "0266700": "LOR-CET-009",
  "0572826": "LOR-CET-010",
  "0266791": "LOR-CET-011",
  "1228543": "LOR-CET-012",
  "1150432": "LOR-CET-013",
  "1148535": "LOR-CET-014",
  "1150515": "LOR-CET-020",
  "1148816": "LOR-CET-021",
  "1149178": "LOR-CET-022",
  "1148691": "LOR-CET-023",
  "1148659": "LOR-CET-024",
  "1148774": "LOR-CET-025",
  "1150473": "LOR-CET-026",
  "1150556": "LOR-CET-027",
  "1230622": "LOR-CET-028",
  "1231141": "LOR-CET-029",
  "1231224": "LOR-CET-030",
  "1148733": "LOR-CET-031",
  "1150671": "LOR-CET-032",
  "1274166": "LOR-CET-033",
  "1527753": "LOR-CET-034",
  "1269802": "LOR-CET-036",
  "0730317": "LOR-CET-037",
  "0566604": "LOR-CET-038",
  "0567172": "LOR-CET-039",
  "1147628": "LOR-CET-040",
  "1150770": "LOR-CET-041",
  "1148436": "LOR-CET-042",
  "1149210": "LOR-CET-043",
  "0566844": "LOR-CET-044",
  "1149533": "LOR-CET-046",
  "1150903": "LOR-CET-048",
  "0534370": "LOR-CET-049",
  "1231588": "LOR-CET-050",
  "0746651": "LOR-CET-052",
  "1152008": "LOR-CET-053"
};

function cleanCell(value: unknown) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function cetproName(value: string) {
  const normalized = cleanCell(value).toLocaleUpperCase("es-PE");
  return normalized.startsWith("CETPRO ") ? normalized : `CETPRO ${normalized}`;
}

function readDirectory(filePath: string) {
  const workbook = XLSX.readFile(filePath, { raw: false });
  const records: DirectorioRecord[] = [];

  for (const [sheetName, ugel] of Object.entries(ugelPorHoja)) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) {
      throw new Error(`No se encontró la hoja requerida: ${sheetName}`);
    }

    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
      raw: false
    });

    for (const row of rows) {
      const codeDigits = cleanCell(row[5]).replace(/\D/g, "");
      if (!codeDigits || codeDigits.length > 7) continue;
      const codigoModular = codeDigits.padStart(7, "0");

      const nombre = cleanCell(row[1]);
      const direccion = cleanCell(row[6]);
      const distrito = cleanCell(row[7]);
      if (!nombre || !direccion || !distrito) {
        throw new Error(`Registro incompleto en ${sheetName}: código ${codigoModular}`);
      }

      records.push({
        codigoModular,
        nombre: cetproName(nombre),
        direccion,
        distrito,
        ugel
      });
    }
  }

  const duplicateCodes = records
    .map((record) => record.codigoModular)
    .filter((code, index, codes) => codes.indexOf(code) !== index);
  if (duplicateCodes.length > 0) {
    throw new Error(`Códigos modulares duplicados: ${[...new Set(duplicateCodes)].join(", ")}`);
  }
  if (records.length !== 50) {
    throw new Error(`Se esperaban 50 CETPRO válidos y se encontraron ${records.length}.`);
  }

  return records;
}

function ugelNames(config: UgelConfig) {
  return [config.nombre, ...(config.aliases ?? [])];
}

async function preview(records: DirectorioRecord[]) {
  const current = await prisma.cetpro.findMany({
    include: { ugel: { select: { nombre: true } } }
  });
  const byCode = new Map(current.map((cetpro) => [cetpro.codigoModular, cetpro]));
  const usedIds = new Set<string>();
  const creates: DirectorioRecord[] = [];

  for (const record of records) {
    const official = byCode.get(record.codigoModular);
    const provisional = byCode.get(codigoProvisionalPorCodigoOficial[record.codigoModular]);
    if (official && provisional && official.id !== provisional.id) {
      throw new Error(`Conflicto entre código oficial y provisional para ${record.codigoModular}.`);
    }
    const match = official ?? provisional;
    if (match) usedIds.add(match.id);
    else creates.push(record);
  }

  const sourceUgelNames = new Set(Object.values(ugelPorHoja).flatMap(ugelNames));
  const deactivates = current.filter(
    (cetpro) => cetpro.estado && sourceUgelNames.has(cetpro.ugel.nombre) && !usedIds.has(cetpro.id)
  );

  console.log(`Vista previa: ${records.length - creates.length} actualizaciones, ${creates.length} altas y ${deactivates.length} bajas lógicas.`);
  if (creates.length > 0) {
    console.log("Altas:");
    for (const record of creates) console.log(`  ${record.codigoModular} | ${record.nombre} | ${record.ugel.nombre}`);
  }
  if (deactivates.length > 0) {
    console.log("Bajas lógicas:");
    for (const cetpro of deactivates) console.log(`  ${cetpro.codigoModular} | ${cetpro.nombre} | ${cetpro.ugel.nombre}`);
  }
}

async function synchronize(records: DirectorioRecord[]) {
  return prisma.$transaction(
    async (tx) => {
      const ugelByName = new Map<string, { id: string; nombre: string }>();

      for (const config of Object.values(ugelPorHoja)) {
        let ugel = await tx.ugel.findFirst({
          where: { nombre: { in: ugelNames(config) } }
        });
        if (ugel) {
          ugel = await tx.ugel.update({
            where: { id: ugel.id },
            data: { nombre: config.nombre, provincia: config.provincia, estado: true }
          });
        } else {
          ugel = await tx.ugel.create({
            data: { nombre: config.nombre, provincia: config.provincia, estado: true }
          });
        }
        ugelByName.set(config.nombre, ugel);
      }

      const current = await tx.cetpro.findMany();
      const byCode = new Map(current.map((cetpro) => [cetpro.codigoModular, cetpro]));
      const usedIds = new Set<string>();
      const targetIds: string[] = [];
      let created = 0;
      let updated = 0;

      for (const record of records) {
        const ugel = ugelByName.get(record.ugel.nombre);
        if (!ugel) throw new Error(`UGEL no preparada: ${record.ugel.nombre}`);

        const official = byCode.get(record.codigoModular);
        const provisional = byCode.get(codigoProvisionalPorCodigoOficial[record.codigoModular]);
        if (official && provisional && official.id !== provisional.id) {
          throw new Error(`Conflicto entre código oficial y provisional para ${record.codigoModular}.`);
        }
        const match = official ?? provisional;
        if (match && usedIds.has(match.id)) {
          throw new Error(`El CETPRO ${match.nombre} coincide con más de un registro del directorio.`);
        }

        const data = {
          ugelId: ugel.id,
          codigoModular: record.codigoModular,
          nombre: record.nombre,
          direccion: record.direccion,
          distrito: record.distrito,
          provincia: record.ugel.provincia,
          estado: true
        };

        if (match) {
          const saved = await tx.cetpro.update({ where: { id: match.id }, data });
          usedIds.add(match.id);
          targetIds.push(saved.id);
          updated += 1;
        } else {
          const saved = await tx.cetpro.create({ data });
          targetIds.push(saved.id);
          created += 1;
        }
      }

      const officialUgelIds = [...ugelByName.values()].map((ugel) => ugel.id);
      const deactivated = await tx.cetpro.updateMany({
        where: {
          ugelId: { in: officialUgelIds },
          id: { notIn: targetIds },
          estado: true
        },
        data: { estado: false }
      });

      await tx.cetpro.updateMany({
        where: { codigoModular: "CET-DEMO-001" },
        data: { estado: false }
      });
      await tx.ugel.updateMany({
        where: { nombre: "UGEL Demo" },
        data: { estado: false }
      });

      return { updated, created, deactivated: deactivated.count };
    },
    { maxWait: 10_000, timeout: 60_000 }
  );
}

async function main() {
  const args = process.argv.slice(2);
  const spreadsheetArg = args.find((arg) => !arg.startsWith("--")) ?? process.env.LORETO_DIRECTORIO_XLSX;
  if (!spreadsheetArg) {
    throw new Error("Uso: npm run prisma:loreto -- <ruta-del-directorio.xlsx> [--dry-run]");
  }

  const filePath = resolve(spreadsheetArg);
  if (!existsSync(filePath)) throw new Error(`No existe el archivo: ${filePath}`);

  const records = readDirectory(filePath);
  await preview(records);
  if (args.includes("--dry-run")) return;

  const result = await synchronize(records);
  const activeUgel = await prisma.ugel.count({ where: { estado: true, nombre: { not: "UGEL Demo" } } });
  const activeCetpro = await prisma.cetpro.count({ where: { estado: true } });
  const pendingAddress = await prisma.cetpro.count({
    where: { estado: true, direccion: { equals: "Por registrar", mode: "insensitive" } }
  });

  console.log(
    `Directorio actualizado: ${result.updated} actualizados, ${result.created} creados y ${result.deactivated} desactivados.`
  );
  console.log(`Resultado: ${activeUgel} UGEL activas, ${activeCetpro} CETPRO activos y ${pendingAddress} direcciones pendientes.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
