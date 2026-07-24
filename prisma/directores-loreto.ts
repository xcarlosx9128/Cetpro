import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

import { loadEnvConfig } from "@next/env";
import { PrismaClient, Rol } from "@prisma/client";
import bcrypt from "bcrypt";
import * as XLSX from "xlsx";

import { directorEmailMapForCetpros } from "../src/lib/director-credentials";

loadEnvConfig(process.cwd());

const prisma = new PrismaClient();

type DirectorRecord = {
  codigoModular: string;
  nombreCompleto: string;
  dni: string;
  correo: string;
  celular: string;
  observacion: string;
};

type PreparedCredential = DirectorRecord & {
  cetproId: string;
  cetproNombre: string;
  ugelNombre: string;
  nombres: string;
  apellidos: string;
  password: string;
  passwordHash: string;
};

const requiredSheets = [
  "UGEL MAYNAS",
  "UGEL CONTAMANA",
  "UGEL REQUENA",
  "UGEL YURIMAGUAS",
  "UGEL DATEM DEL MARAÑON",
  "UGEL RAMON CASTILLA",
  "UGEL NAUTA",
  "UGEL PUTUMAYO"
];

const missingIdentityFallback: Record<string, Pick<DirectorRecord, "dni" | "correo" | "observacion">> = {
  "1149178": {
    dni: "00000000",
    correo: "director_lasertec@cetpro.edu.pe",
    observacion: "DNI y correo temporales: el directorio fuente no consigna esos datos. Regularizar."
  }
};

function cleanCell(value: unknown) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

function lines(value: unknown) {
  return String(value ?? "")
    .replace(/\r/g, "")
    .split(/\n+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function emails(value: unknown) {
  return String(value ?? "").match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? [];
}

function normalizeDirectorName(value: string) {
  return cleanCell(value).replace(/\s*\((?:director|directora)\)\s*$/i, "");
}

function splitName(fullName: string) {
  const parts = fullName.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return { nombres: parts[0], apellidos: "" };
  if (parts.length === 2) return { nombres: parts[0], apellidos: parts[1] };
  return {
    nombres: parts.slice(0, -2).join(" "),
    apellidos: parts.slice(-2).join(" ")
  };
}

function readDirectors(filePath: string) {
  const workbook = XLSX.readFile(filePath, { raw: false });
  const records: DirectorRecord[] = [];

  for (const sheetName of requiredSheets) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) throw new Error(`No se encontró la hoja requerida: ${sheetName}`);

    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
      raw: false
    });

    for (const row of rows) {
      const codeDigits = cleanCell(row[5]).replace(/\D/g, "");
      if (!codeDigits || codeDigits.length > 7) continue;
      const codigoModular = codeDigits.padStart(7, "0");

      const nameEntries = lines(row[9]);
      const dniEntries = lines(row[10])
        .map((value) => value.replace(/\D/g, ""))
        .filter(Boolean);
      const emailEntries = emails(row[11]).map((value) => value.toLowerCase());
      const phoneEntries = lines(row[12]);
      const fallback = missingIdentityFallback[codigoModular];

      const nombreCompleto = normalizeDirectorName(nameEntries[0] ?? "");
      const dni = dniEntries[0] ?? fallback?.dni ?? "";
      const correo = emailEntries[0] ?? fallback?.correo ?? "";
      const celular = phoneEntries[0] ?? "";
      const observacion = fallback?.observacion ?? "";

      if (!nombreCompleto) throw new Error(`Falta director para el CETPRO ${codigoModular}.`);
      if (!/^\d{8}$/.test(dni)) throw new Error(`DNI inválido para ${nombreCompleto} (${codigoModular}).`);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        throw new Error(`Correo inválido para ${nombreCompleto} (${codigoModular}).`);
      }

      records.push({ codigoModular, nombreCompleto, dni, correo, celular, observacion });
    }
  }

  if (records.length !== 50) {
    throw new Error(`Se esperaban 50 directores y se encontraron ${records.length}.`);
  }

  for (const field of ["codigoModular", "dni", "correo"] as const) {
    const values = records.map((record) => record[field].toLowerCase());
    const duplicates = values.filter((value, index) => values.indexOf(value) !== index);
    if (duplicates.length > 0) {
      throw new Error(`${field} duplicado: ${[...new Set(duplicates)].join(", ")}`);
    }
  }

  return records;
}

function makePassword() {
  return `Ct!${randomBytes(10).toString("base64url")}9a`;
}

function createWorkbook(credentials: PreparedCredential[]) {
  const rows = credentials.map((credential) => ({
    UGEL: credential.ugelNombre,
    "CÓDIGO MODULAR": credential.codigoModular,
    CETPRO: credential.cetproNombre,
    "DIRECTOR(A)": credential.nombreCompleto,
    "DNI / USUARIO": credential.dni,
    "CORREO / USUARIO": credential.correo,
    "CONTRASEÑA TEMPORAL": credential.password,
    TELÉFONO: credential.celular,
    OBSERVACIÓN: credential.observacion
  }));

  const workbook = XLSX.utils.book_new();
  const credentialsSheet = XLSX.utils.json_to_sheet(rows);
  credentialsSheet["!cols"] = [
    { wch: 42 },
    { wch: 16 },
    { wch: 52 },
    { wch: 42 },
    { wch: 18 },
    { wch: 38 },
    { wch: 26 },
    { wch: 18 },
    { wch: 80 }
  ];
  credentialsSheet["!autofilter"] = { ref: `A1:I${rows.length + 1}` };
  XLSX.utils.book_append_sheet(workbook, credentialsSheet, "CREDENCIALES");

  const instructions = XLSX.utils.aoa_to_sheet([
    ["CREDENCIALES DE DIRECTORES CETPRO - LORETO 2026"],
    [],
    ["Ingreso", "Se puede iniciar sesión con el correo o el DNI."],
    ["Seguridad", "Entregar cada credencial únicamente a su titular. No compartir este archivo completo."],
    ["Contraseñas", "Las contraseñas fueron generadas de forma aleatoria y son diferentes para cada cuenta."],
    ["LASERTEC", "El directorio no consigna DNI ni correo. Los valores asignados son temporales y deben regularizarse."]
  ]);
  instructions["!cols"] = [{ wch: 24 }, { wch: 110 }];
  XLSX.utils.book_append_sheet(workbook, instructions, "INSTRUCCIONES");

  return workbook;
}

async function buildPreview(records: DirectorRecord[]) {
  const codes = records.map((record) => record.codigoModular);
  const cetpros = await prisma.cetpro.findMany({
    where: { codigoModular: { in: codes }, estado: true },
    include: {
      ugel: { select: { nombre: true } },
      usuarios: { where: { rol: Rol.DIRECTOR }, select: { id: true } }
    }
  });
  if (cetpros.length !== records.length) {
    const found = new Set(cetpros.map((cetpro) => cetpro.codigoModular));
    const missing = codes.filter((code) => !found.has(code));
    throw new Error(`CETPRO activos no encontrados: ${missing.join(", ")}`);
  }

  const duplicateDirectors = cetpros.filter((cetpro) => cetpro.usuarios.length > 1);
  if (duplicateDirectors.length > 0) {
    throw new Error(
      `Hay más de una cuenta DIRECTOR en: ${duplicateDirectors.map((cetpro) => cetpro.nombre).join(", ")}`
    );
  }

  const existingDirectorIds = new Set(cetpros.flatMap((cetpro) => cetpro.usuarios.map((user) => user.id)));
  const emailByCetpro = directorEmailMapForCetpros(cetpros.map((cetpro) => ({
    id: cetpro.id,
    nombre: cetpro.nombre,
    codigoModular: cetpro.codigoModular,
    ugelNombre: cetpro.ugel.nombre
  })));
  const institutionalEmails = [...emailByCetpro.values()];
  const identityUsers = await prisma.usuario.findMany({
    where: {
      OR: [
        { dni: { in: records.map((record) => record.dni) } },
        { correo: { in: institutionalEmails } }
      ]
    },
    select: { id: true, dni: true, correo: true, rol: true }
  });
  const conflicts = identityUsers.filter((user) => !existingDirectorIds.has(user.id));
  if (conflicts.length > 0) {
    throw new Error(`Hay ${conflicts.length} DNI o correos que ya pertenecen a otras cuentas.`);
  }

  const updates = cetpros.filter((cetpro) => cetpro.usuarios.length === 1).length;
  return { cetpros, updates, creates: records.length - updates };
}

async function synchronize(records: DirectorRecord[], outputPath: string) {
  const preview = await buildPreview(records);
  const cetproByCode = new Map(preview.cetpros.map((cetpro) => [cetpro.codigoModular, cetpro]));
  const emailByCetpro = directorEmailMapForCetpros(preview.cetpros.map((cetpro) => ({
    id: cetpro.id,
    nombre: cetpro.nombre,
    codigoModular: cetpro.codigoModular,
    ugelNombre: cetpro.ugel.nombre
  })));
  const credentials: PreparedCredential[] = [];

  for (const record of records) {
    const cetpro = cetproByCode.get(record.codigoModular);
    if (!cetpro) throw new Error(`CETPRO no preparado: ${record.codigoModular}`);
    const password = makePassword();
    const name = splitName(record.nombreCompleto);
    credentials.push({
      ...record,
      correo: emailByCetpro.get(cetpro.id)!,
      cetproId: cetpro.id,
      cetproNombre: cetpro.nombre,
      ugelNombre: cetpro.ugel.nombre,
      ...name,
      password,
      passwordHash: await bcrypt.hash(password, 12)
    });
  }

  await prisma.$transaction(
    async (tx) => {
      for (const credential of credentials) {
        const existing = await tx.usuario.findFirst({
          where: { cetproId: credential.cetproId, rol: Rol.DIRECTOR }
        });
        const data = {
          cetproId: credential.cetproId,
          ugelId: null,
          dni: credential.dni,
          nombres: credential.nombres,
          apellidos: credential.apellidos,
          correo: credential.correo,
          celular: credential.celular || null,
          passwordHash: credential.passwordHash,
          rol: Rol.DIRECTOR,
          estado: true
        };

        if (existing) await tx.usuario.update({ where: { id: existing.id }, data });
        else await tx.usuario.create({ data });
      }
    },
    { maxWait: 10_000, timeout: 60_000 }
  );

  mkdirSync(dirname(outputPath), { recursive: true });
  XLSX.writeFile(createWorkbook(credentials), outputPath);
  return preview;
}

async function main() {
  const args = process.argv.slice(2);
  const spreadsheetArg = args.find((arg) => !arg.startsWith("--")) ?? process.env.LORETO_DIRECTORIO_XLSX;
  const outputArg = args.find((arg) => arg.startsWith("--output="))?.slice("--output=".length);
  if (!spreadsheetArg) {
    throw new Error(
      "Uso: npm run prisma:directores -- <ruta-del-directorio.xlsx> [--dry-run] [--output=<credenciales.xlsx>]"
    );
  }

  const filePath = resolve(spreadsheetArg);
  const outputPath = resolve(outputArg ?? ".codex-run/credenciales-directores-cetpro-loreto-2026.xlsx");
  if (!existsSync(filePath)) throw new Error(`No existe el archivo: ${filePath}`);

  const records = readDirectors(filePath);
  const preview = await buildPreview(records);
  console.log(`Vista previa: ${preview.updates} cuentas por actualizar y ${preview.creates} cuentas por crear.`);
  console.log("LASERTEC usará identidad temporal porque el Excel no consigna DNI ni correo.");
  if (args.includes("--dry-run")) return;

  const result = await synchronize(records, outputPath);
  console.log(`Credenciales creadas: ${result.updates} cuentas actualizadas y ${result.creates} cuentas nuevas.`);
  console.log(`Archivo de entrega: ${outputPath}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
