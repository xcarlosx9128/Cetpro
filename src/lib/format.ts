import { EstadoDocumento, Rol, TipoDocumento } from "@prisma/client";

export const roleLabels: Record<Rol, string> = {
  ADMINISTRADOR: "Administrador",
  DIRECTOR: "Director",
  DOCENTE: "Docente",
  ESPECIALISTA_UGEL: "Especialista UGEL",
  ESPECIALISTA_DREL: "Especialista DREL"
};

export const tipoDocumentoLabels: Record<TipoDocumento, string> = {
  CERTIFICADO: "Certificado",
  TITULO_AUXILIAR_TECNICO: "Título Auxiliar Técnico",
  TITULO_TECNICO: "Título Técnico"
};

export const estadoDocumentoLabels: Record<EstadoDocumento, string> = {
  BORRADOR: "Borrador",
  VALIDADO: "Validado",
  OBSERVADO: "Observado",
  ANULADO: "Anulado"
};

export function formatDate(value: Date | string | null | undefined) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(new Date(value));
}

export function formatDateInput(value: Date | string | null | undefined) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

export function maskDni(dni: string) {
  if (dni.length <= 2) return dni;
  return `${"*".repeat(Math.max(0, dni.length - 2))}${dni.slice(-2)}`;
}

export function fullName(person: { nombres: string; apellidos: string }) {
  return `${person.nombres} ${person.apellidos}`.trim();
}

export function normalizeText(value: FormDataEntryValue | null) {
  return String(value ?? "").trim();
}

export function activeLabel(value: boolean) {
  return value ? "Activo" : "Inactivo";
}

export function moneylessNumber(value: number) {
  return new Intl.NumberFormat("es-PE").format(value);
}
