import { Rol } from "@prisma/client";
import { Save } from "lucide-react";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createEstudiante } from "@/server/actions/director";

export default async function NuevoEstudiantePage() {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const programas = await prisma.programaEstudio.findMany({
    where: { cetproId: user.cetproId, estado: true },
    orderBy: { nombre: "asc" }
  });

  return (
    <>
      <PageHeader title="Nuevo estudiante" description="El estudiante se asociara automaticamente al CETPRO del director." />
      <section className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <form action={createEstudiante} className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Programa</label>
            <select name="programaEstudioId" className="input mt-1" required>
              <option value="">Seleccionar</option>
              {programas.map((programa) => <option key={programa.id} value={programa.id}>{programa.nombre}</option>)}
            </select>
          </div>
          <div>
            <label className="label">DNI</label>
            <input name="dni" className="input mt-1" maxLength={8} required />
          </div>
          <div>
            <label className="label">Nombres</label>
            <input name="nombres" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Apellidos</label>
            <input name="apellidos" className="input mt-1" required />
          </div>
          <div>
            <label className="label">Fecha de nacimiento</label>
            <input name="fechaNacimiento" type="date" className="input mt-1" />
          </div>
          <div className="md:col-span-2">
            <button className="btn-primary" type="submit">
              <Save className="h-4 w-4" />
              Guardar estudiante
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
