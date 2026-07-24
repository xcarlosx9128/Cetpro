"use client";

import { useMemo, useState } from "react";

export type MatriculaAperturaOption = {
  id: string;
  label: string;
  grupos: Array<{
    numeroGrupo: number;
    numeroModulo: number;
    docente?: {
      nombres: string;
      apellidos: string;
    } | null;
  }>;
};

export function MatriculaFields({
  aperturas,
  defaultAperturaId,
  defaultGrupo = 1
}: {
  aperturas: MatriculaAperturaOption[];
  defaultAperturaId?: string | null;
  defaultGrupo?: number;
}) {
  const [aperturaId, setAperturaId] = useState(defaultAperturaId ?? aperturas[0]?.id ?? "");
  const selected = aperturas.find((apertura) => apertura.id === aperturaId);
  const grupos = useMemo(() => selected?.grupos ?? [{ numeroGrupo: 1, numeroModulo: 1 }], [selected?.grupos]);
  const defaultNumeroGrupo = grupos.some((grupo) => grupo.numeroGrupo === defaultGrupo)
    ? defaultGrupo
    : grupos[0]?.numeroGrupo ?? 1;

  return (
    <>
      <div>
        <label className="label">Curso</label>
        <select
          name="cicloProgramaEstudioId"
          value={aperturaId}
          onChange={(event) => setAperturaId(event.target.value)}
          className="input mt-1"
          required
        >
          {aperturas.map((apertura) => (
            <option key={apertura.id} value={apertura.id}>
              {apertura.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">Grupo</label>
        <select key={aperturaId} name="numeroGrupo" defaultValue={defaultNumeroGrupo} className="input mt-1" required>
          {grupos.map((grupo) => (
            <option key={grupo.numeroGrupo} value={grupo.numeroGrupo}>
              Grupo {grupo.numeroGrupo} / M{grupo.numeroModulo}{grupo.docente ? ` / ${grupo.docente.apellidos}, ${grupo.docente.nombres}` : ""}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
