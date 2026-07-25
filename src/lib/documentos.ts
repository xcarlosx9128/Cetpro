import { TipoDocumento } from "@prisma/client";

export function normalizeModulo(value: string) {
  const normalized = value.trim().toUpperCase().replace(/\s+/g, "");

  if (!/^M\d{1,2}$/.test(normalized)) {
    throw new Error("El modulo debe tener el formato M1, M2, M3...");
  }

  return normalized;
}

export function moduloNumberFromCode(value: string) {
  const normalized = normalizeModulo(value);
  return Number.parseInt(normalized.slice(1), 10);
}

export function moduloCodeFromNumber(value: number) {
  return normalizeModulo(`M${value}`);
}

export function documentYear(fechaEmision: Date) {
  return fechaEmision.getUTCFullYear();
}

export function formatDocumentoModular({
  correlativo,
  codigoPrograma,
  modulo,
  dni,
  fechaEmision
}: {
  correlativo: number | string;
  codigoPrograma: string;
  modulo: string;
  dni: string;
  fechaEmision: Date;
}) {
  const correlativoTexto = String(Number.parseInt(String(correlativo), 10)).padStart(4, "0");
  return `${correlativoTexto}-${codigoPrograma}-${normalizeModulo(modulo)}-${dni}-${documentYear(fechaEmision)}`;
}

export function isTituloDocumento(tipo: TipoDocumento) {
  return tipo === TipoDocumento.TITULO_AUXILIAR_TECNICO || tipo === TipoDocumento.TITULO_TECNICO;
}

export function codigoTituloDocumento(tipo: TipoDocumento) {
  if (tipo === TipoDocumento.TITULO_AUXILIAR_TECNICO) return "AT";
  if (tipo === TipoDocumento.TITULO_TECNICO) return "T";
  throw new Error("El tipo de documento no corresponde a un titulo.");
}

export function formatTituloDocumento({
  correlativo,
  tipo,
  dni,
  fechaEmision
}: {
  correlativo: number | string;
  tipo: TipoDocumento;
  dni: string;
  fechaEmision: Date;
}) {
  const correlativoTexto = String(Number.parseInt(String(correlativo), 10)).padStart(3, "0");
  return `${correlativoTexto}${codigoTituloDocumento(tipo)}-${dni}-${documentYear(fechaEmision)}`;
}

export function correlativoFromNumeroDocumento(numeroDocumento: string) {
  const match = numeroDocumento.match(/^(\d+)/);
  return match ? String(Number.parseInt(match[1], 10)) : null;
}

export function nextCorrelativoFromNumeros(numerosDocumento: string[]) {
  const max = numerosDocumento.reduce((currentMax, numeroDocumento) => {
    const correlativo = Number.parseInt(correlativoFromNumeroDocumento(numeroDocumento) ?? "0", 10);
    return Number.isFinite(correlativo) ? Math.max(currentMax, correlativo) : currentMax;
  }, 0);
  return max + 1;
}
