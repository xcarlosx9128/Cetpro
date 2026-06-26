type PeriodoWindowInput = {
  fechaFin: Date;
  diasRegistroCertificaciones: number;
};

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function endOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));
}

export function certificationWindow(periodo: PeriodoWindowInput) {
  const inicio = startOfUtcDay(addDays(periodo.fechaFin, 1));
  const fin = endOfUtcDay(addDays(inicio, Math.max(1, periodo.diasRegistroCertificaciones) - 1));
  const now = new Date();

  return {
    inicio,
    fin,
    activo: now >= inicio && now <= fin,
    vencido: now > fin,
    porAbrir: now < inicio
  };
}

export function isCertificationWindowActive(periodo: PeriodoWindowInput) {
  return certificationWindow(periodo).activo;
}

export function certificationWindowLabel(periodo: PeriodoWindowInput) {
  const window = certificationWindow(periodo);
  if (window.activo) return "Activo";
  if (window.porAbrir) return "Por abrir";
  return "Cerrado";
}
