export const DIRECTOR_EMAIL_DOMAIN = "cetpro.com";

type CetproEmailIdentity = {
  id: string;
  nombre: string;
  codigoModular: string;
  ugelNombre: string;
};

function emailPart(value: string, removablePrefix?: RegExp) {
  return value
    .trim()
    .replace(removablePrefix ?? /$^/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function directorEmailForCetpro(cetproName: string, qualifier?: string) {
  const institutionalName = emailPart(cetproName, /^cetpro(?:\s+|$)/i);
  const qualifierPart = qualifier ? emailPart(qualifier, /^ugel(?:\s+|$)/i) : "";
  const localPart = qualifierPart ? `${institutionalName}_${qualifierPart}` : institutionalName;

  if (!localPart) {
    throw new Error(`No se puede generar un correo para el CETPRO: ${cetproName}`);
  }
  if (localPart.length > 64) {
    throw new Error(`El nombre del CETPRO excede el limite de correo: ${cetproName}`);
  }

  return `${localPart}@${DIRECTOR_EMAIL_DOMAIN}`;
}

export function directorEmailMapForCetpros(cetpros: CetproEmailIdentity[]) {
  const baseEmails = new Map(cetpros.map((cetpro) => [cetpro.id, directorEmailForCetpro(cetpro.nombre)]));
  const baseCounts = new Map<string, number>();
  for (const email of baseEmails.values()) baseCounts.set(email, (baseCounts.get(email) ?? 0) + 1);

  const candidates = new Map(cetpros.map((cetpro) => {
    const baseEmail = baseEmails.get(cetpro.id)!;
    const email = (baseCounts.get(baseEmail) ?? 0) > 1
      ? directorEmailForCetpro(cetpro.nombre, cetpro.ugelNombre)
      : baseEmail;
    return [cetpro.id, email];
  }));

  const candidateCounts = new Map<string, number>();
  for (const email of candidates.values()) candidateCounts.set(email, (candidateCounts.get(email) ?? 0) + 1);
  for (const cetpro of cetpros) {
    const email = candidates.get(cetpro.id)!;
    if ((candidateCounts.get(email) ?? 0) > 1) {
      candidates.set(cetpro.id, directorEmailForCetpro(`${cetpro.nombre} ${cetpro.codigoModular}`));
    }
  }

  const emails = [...candidates.values()];
  if (new Set(emails).size !== emails.length) {
    throw new Error("No se pudieron generar correos institucionales unicos.");
  }
  return candidates;
}
