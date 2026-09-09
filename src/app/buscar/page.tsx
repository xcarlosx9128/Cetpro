import { CircleAlert, SearchX, UsersRound } from "lucide-react";

import { PublicStudentResult, PublicVerificationShell } from "@/components/public-verification";
import { searchPublicStudents } from "@/lib/public-student-search";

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
        <section className="surface flex flex-col items-start gap-4 p-6 sm:flex-row sm:p-8">
          <span className="icon-tile bg-amber-50 text-amber-700 ring-amber-200">
            <CircleAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="eyebrow text-amber-700">Revisa la búsqueda</p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink-900">Ingresa un DNI válido</h1>
            <p className="mt-2 text-sm leading-6 text-ink-600">
              La búsqueda pública requiere 8 dígitos numéricos.
            </p>
          </div>
        </section>
      </PublicVerificationShell>
    );
  }

  const result = await searchPublicStudents(dni);

  if (result.status === "unavailable") {
    return (
      <PublicVerificationShell searchDni={dni}>
        <section className="surface px-6 py-10 text-center sm:px-8 sm:py-12" role="status">
          <span className="icon-tile mx-auto h-14 w-14 bg-amber-50 text-amber-700 ring-amber-200">
            <CircleAlert className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="eyebrow mt-5 text-amber-700">Consulta temporalmente no disponible</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink-900">No pudimos completar la búsqueda</h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-ink-600">
            En este momento no podemos consultar los registros. Intenta buscar nuevamente en unos minutos.
          </p>
          <a href="#dni" className="btn-secondary mt-5">Volver a intentar</a>
        </section>
      </PublicVerificationShell>
    );
  }

  const { estudiantes } = result;

  if (!estudiantes.length) {
    return (
      <PublicVerificationShell searchDni={dni}>
        <section className="surface px-6 py-10 text-center sm:px-8 sm:py-12" role="status">
          <span className="icon-tile mx-auto h-14 w-14 bg-ink-50 text-ink-400 ring-ink-200">
            <SearchX className="h-6 w-6" aria-hidden="true" />
          </span>
          <p className="eyebrow mt-5">Consulta pública</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink-900">Estudiante no encontrado</h1>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-ink-600">
            No se encontró un estudiante registrado y activo con el DNI ingresado. Verifica los 8 dígitos o consulta con su CETPRO.
          </p>
          <a href="#dni" className="btn-secondary mt-5">Buscar otro DNI</a>
        </section>
      </PublicVerificationShell>
    );
  }

  return (
    <PublicVerificationShell searchDni={dni}>
      {estudiantes.length > 1 ? (
        <div className="surface-muted mb-6 flex items-start gap-3 border-brand-100 bg-brand-50/80 p-4 text-sm font-semibold text-brand-800">
          <UsersRound className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>Se encontraron {estudiantes.length} registros asociados al DNI consultado.</p>
        </div>
      ) : null}
      <div className="space-y-10 lg:space-y-12">
        {estudiantes.map((estudiante) => (
          <PublicStudentResult key={estudiante.id} estudiante={estudiante} />
        ))}
      </div>
    </PublicVerificationShell>
  );
}
