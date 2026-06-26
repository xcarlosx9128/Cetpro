import { EstadoDocumento } from "@prisma/client";
import { SearchX } from "lucide-react";

import { PublicStudentResult, PublicVerificationShell } from "@/components/public-verification";
import { prisma } from "@/lib/prisma";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getDni(params: Record<string, string | string[] | undefined>) {
  const raw = params.dni;
  return (Array.isArray(raw) ? raw[0] : raw ?? "").trim();
}

export default async function BuscarPage({ searchParams }: Props) {
  const params = (await searchParams) ?? {};
  const dni = getDni(params);
  const validDni = /^\d{8}$/.test(dni);

  if (!validDni) {
    return (
      <PublicVerificationShell searchDni={dni}>
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-amber-800">
          <h1 className="text-lg font-bold">Ingresa un DNI valido</h1>
          <p className="mt-1 text-sm">La busqueda publica requiere 8 digitos numericos.</p>
        </section>
      </PublicVerificationShell>
    );
  }

  const estudiantes = await prisma.estudiante.findMany({
    where: {
      dni,
      estado: true
    },
    include: {
      cetpro: { include: { ugel: true } },
      programaEstudio: true,
      documentos: {
        where: { estado: EstadoDocumento.VALIDADO },
        include: { cetpro: true },
        orderBy: { fechaEmision: "desc" }
      }
    },
    orderBy: [
      { cetpro: { nombre: "asc" } },
      { apellidos: "asc" },
      { nombres: "asc" }
    ],
    take: 20
  });

  if (!estudiantes.length) {
    return (
      <PublicVerificationShell searchDni={dni}>
        <section className="rounded-lg border border-ink-100 bg-white p-6 text-center shadow-soft">
          <SearchX className="mx-auto h-12 w-12 text-ink-300" />
          <h1 className="mt-4 text-2xl font-bold text-ink-900">Sin resultados</h1>
          <p className="mt-2 text-sm text-ink-500">
            No se encontro un estudiante activo con ese DNI en los CETPRO registrados.
          </p>
        </section>
      </PublicVerificationShell>
    );
  }

  return (
    <PublicVerificationShell searchDni={dni}>
      {estudiantes.length > 1 ? (
        <div className="mb-4 rounded-md border border-brand-100 bg-brand-50 p-3 text-sm font-semibold text-brand-700">
          Se encontraron {estudiantes.length} registros asociados al DNI consultado.
        </div>
      ) : null}
      <div className="space-y-6">
        {estudiantes.map((estudiante) => (
          <PublicStudentResult key={estudiante.id} estudiante={estudiante} />
        ))}
      </div>
    </PublicVerificationShell>
  );
}
