export type NivelFormacionCnof = 1 | 2;

export type ParsedCodigoCnof = {
  codigoCompleto: string;
  codigoBase: string;
  nivelFormacion: NivelFormacionCnof;
  nombreNivel: string;
  correlativoPrograma: string;
};

const codigoCnofPattern = /^(C\d{4})-([12])-(\d{3})$/;

export function nombreNivelCnof(nivelFormacion: NivelFormacionCnof) {
  return nivelFormacion === 1 ? "Auxiliar Técnico" : "Técnico";
}

export function parseCodigoCnof(codigoCompleto: string): ParsedCodigoCnof {
  const normalized = codigoCompleto.trim().toUpperCase();
  const match = codigoCnofPattern.exec(normalized);

  if (!match) {
    throw new Error("El código CNOF debe tener el formato C0610-1-001.");
  }

  const [, codigoBase, nivelTexto, correlativoPrograma] = match;
  const nivelFormacion = Number(nivelTexto) as NivelFormacionCnof;

  if (nivelFormacion !== 1 && nivelFormacion !== 2) {
    throw new Error("El nivel de formación debe ser 1 = Auxiliar Técnico o 2 = Técnico.");
  }

  return {
    codigoCompleto: normalized,
    codigoBase,
    nivelFormacion,
    nombreNivel: nombreNivelCnof(nivelFormacion),
    correlativoPrograma
  };
}

export function tryParseCodigoCnof(codigoCompleto: string) {
  try {
    return parseCodigoCnof(codigoCompleto);
  } catch {
    return null;
  }
}
