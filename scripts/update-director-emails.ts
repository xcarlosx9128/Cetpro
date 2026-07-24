import { loadEnvConfig } from "@next/env";
import { PrismaClient, Rol } from "@prisma/client";
import bcrypt from "bcrypt";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import * as XLSX from "xlsx";

import { directorEmailMapForCetpros } from "../src/lib/director-credentials";

loadEnvConfig(process.cwd());

const prisma = new PrismaClient();
const sourceWorkbookPath = resolve(".codex-run/credenciales-directores-cetpro-loreto-2026.xlsx");
const outputWorkbookPath = resolve(".codex-run/credenciales-directores-genericas-cetpro-2026.xlsx");
const rollbackWorkbookPath = resolve(".codex-run/respaldo-correos-directores-anteriores-2026.xlsx");

type WorkbookRow = Record<string, unknown>;

function normalizeKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function cell(row: WorkbookRow, expectedKey: string) {
  const entry = Object.entries(row).find(([key]) => normalizeKey(key) === expectedKey);
  return String(entry?.[1] ?? "").trim();
}

function modularCode(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits ? digits.padStart(7, "0") : value;
}

function readExistingCredentials() {
  if (!existsSync(sourceWorkbookPath)) {
    throw new Error(`No existe el archivo de credenciales: ${sourceWorkbookPath}`);
  }

  const workbook = XLSX.readFile(sourceWorkbookPath);
  const sheet = workbook.Sheets["CREDENCIALES"] ?? workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<WorkbookRow>(sheet, { defval: "" });
  const byCode = new Map<string, { password: string; observacion: string }>();

  for (const row of rows) {
    const code = modularCode(cell(row, "codigomodular"));
    const password = cell(row, "contrasenatemporal");
    if (code && password) {
      byCode.set(code, {
        password,
        observacion: cell(row, "observacion")
      });
    }
  }

  return byCode;
}

function writeWorkbook(filePath: string, rows: Record<string, unknown>[], instructions?: string[][]) {
  mkdirSync(dirname(filePath), { recursive: true });
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet["!cols"] = [
    { wch: 38 },
    { wch: 16 },
    { wch: 54 },
    { wch: 42 },
    { wch: 18 },
    { wch: 52 },
    { wch: 26 },
    { wch: 18 },
    { wch: 80 }
  ];
  sheet["!autofilter"] = { ref: `A1:I${rows.length + 1}` };
  XLSX.utils.book_append_sheet(workbook, sheet, "CREDENCIALES");

  if (instructions) {
    const instructionSheet = XLSX.utils.aoa_to_sheet(instructions);
    instructionSheet["!cols"] = [{ wch: 24 }, { wch: 110 }];
    XLSX.utils.book_append_sheet(workbook, instructionSheet, "INSTRUCCIONES");
  }

  XLSX.writeFile(workbook, filePath);
}

async function prepare() {
  const [directors, activeCetpros] = await Promise.all([
    prisma.usuario.findMany({
      where: { rol: Rol.DIRECTOR, estado: true },
      include: { cetpro: { include: { ugel: { select: { nombre: true } } } } },
      orderBy: { correo: "asc" }
    }),
    prisma.cetpro.count({ where: { estado: true } })
  ]);

  if (directors.some((director) => !director.cetpro)) {
    throw new Error("Hay directores activos sin CETPRO asignado.");
  }
  if (directors.length !== activeCetpros) {
    throw new Error(`Hay ${directors.length} directores para ${activeCetpros} CETPRO activos.`);
  }

  const credentials = readExistingCredentials();
  const emailByCetpro = directorEmailMapForCetpros(directors.map((director) => ({
    id: director.cetpro!.id,
    nombre: director.cetpro!.nombre,
    codigoModular: director.cetpro!.codigoModular,
    ugelNombre: director.cetpro!.ugel.nombre
  })));
  const prepared = directors.map((director) => {
    const cetpro = director.cetpro!;
    const saved = credentials.get(cetpro.codigoModular);
    if (!saved) throw new Error(`No hay credencial respaldada para ${cetpro.nombre}.`);
    return {
      director,
      cetpro,
      correoAnterior: director.correo,
      correoNuevo: emailByCetpro.get(cetpro.id)!,
      password: saved.password,
      observacion: saved.observacion
    };
  });

  const emailCounts = new Map<string, number>();
  for (const item of prepared) {
    emailCounts.set(item.correoNuevo, (emailCounts.get(item.correoNuevo) ?? 0) + 1);
  }
  const duplicateEmails = [...emailCounts.entries()].filter(([, count]) => count > 1).map(([email]) => email);
  if (duplicateEmails.length > 0) {
    throw new Error(`Correos genericos duplicados: ${duplicateEmails.join(", ")}`);
  }

  const directorIds = new Set(prepared.map((item) => item.director.id));
  const conflicts = await prisma.usuario.findMany({
    where: { correo: { in: prepared.map((item) => item.correoNuevo) } },
    select: { id: true, correo: true }
  });
  const externalConflicts = conflicts.filter((user) => !directorIds.has(user.id));
  if (externalConflicts.length > 0) {
    throw new Error(`Hay correos genericos usados por otras cuentas: ${externalConflicts.map((user) => user.correo).join(", ")}`);
  }

  const passwordChecks = await Promise.all(
    prepared.map((item) => bcrypt.compare(item.password, item.director.passwordHash))
  );
  const invalidPasswords = passwordChecks.filter((matches) => !matches).length;
  if (invalidPasswords > 0) {
    throw new Error(`${invalidPasswords} contrasenas del archivo ya no coinciden con la base de datos.`);
  }

  return prepared;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const prepared = await prepare();

  console.log(`Vista previa: ${prepared.length} correos genericos, sin duplicados.`);
  for (const item of prepared.slice(0, 10)) {
    console.log(`${item.cetpro.nombre} -> ${item.correoNuevo}`);
  }

  if (!apply) {
    console.log("Sin cambios. Ejecuta con --apply para actualizar la base y generar el archivo final.");
    return;
  }

  writeWorkbook(
    rollbackWorkbookPath,
    prepared.map((item) => ({
      UGEL: item.cetpro.ugel.nombre,
      "CODIGO MODULAR": item.cetpro.codigoModular,
      CETPRO: item.cetpro.nombre,
      "DIRECTOR(A)": `${item.director.nombres} ${item.director.apellidos}`,
      DNI: item.director.dni,
      "CORREO ANTERIOR": item.correoAnterior,
      "CORREO NUEVO": item.correoNuevo,
      ESTADO: "ACTIVO",
      OBSERVACION: "Respaldo previo al cambio de correo institucional"
    }))
  );

  await prisma.$transaction(
    prepared.map((item) => prisma.usuario.update({
      where: { id: item.director.id },
      data: { correo: item.correoNuevo }
    }))
  );

  writeWorkbook(
    outputWorkbookPath,
    prepared.map((item) => ({
      UGEL: item.cetpro.ugel.nombre,
      "CODIGO MODULAR": item.cetpro.codigoModular,
      CETPRO: item.cetpro.nombre,
      "DIRECTOR(A)": `${item.director.nombres} ${item.director.apellidos}`,
      "DNI / USUARIO": item.director.dni,
      "CORREO / USUARIO": item.correoNuevo,
      "CONTRASENA TEMPORAL": item.password,
      TELEFONO: item.director.celular ?? "",
      OBSERVACION: item.observacion
    })),
    [
      ["CREDENCIALES GENERICAS DE DIRECTORES CETPRO - LORETO 2026"],
      [],
      ["Ingreso", "Se puede iniciar sesion con el correo institucional o el DNI."],
      ["Correo", "El correo pertenece al CETPRO y se conserva cuando cambia la persona directora."],
      ["Contrasena", "Las contrasenas no fueron modificadas por este proceso."],
      ["Seguridad", "Entregar cada credencial unicamente al CETPRO correspondiente."]
    ]
  );

  console.log(`Actualizados: ${prepared.length} directores.`);
  console.log(`Credenciales finales: ${outputWorkbookPath}`);
  console.log(`Respaldo de correos anteriores: ${rollbackWorkbookPath}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
