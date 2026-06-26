import { Rol } from "@prisma/client";
import { Save } from "lucide-react";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { updateOwnCetpro } from "@/server/actions/director";

export default async function DirectorCetproPage() {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();

  const cetpro = await prisma.cetpro.findUnique({
    where: { id: user.cetproId },
    include: { ugel: true }
  });
  if (!cetpro) notFound();

  return (
    <>
      <PageHeader title="Mi CETPRO" description="Configuracion institucional del CETPRO asignado." />
      <section className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <form action={updateOwnCetpro} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="ugelId" value={cetpro.ugelId} />
          <div>
            <label className="label">UGEL</label>
            <input value={cetpro.ugel.nombre} className="input mt-1 bg-ink-50" readOnly />
          </div>
          <div>
            <label className="label">Codigo modular</label>
            <input name="codigoModular" defaultValue={cetpro.codigoModular} className="input mt-1" required />
          </div>
          <div className="md:col-span-2">
            <label className="label">Nombre</label>
            <input name="nombre" defaultValue={cetpro.nombre} className="input mt-1" required />
          </div>
          <div className="md:col-span-2">
            <label className="label">Direccion</label>
            <input name="direccion" defaultValue={cetpro.direccion} className="input mt-1" required />
          </div>
          <div>
            <label className="label">Distrito</label>
            <input name="distrito" defaultValue={cetpro.distrito} className="input mt-1" required />
          </div>
          <div>
            <label className="label">Provincia</label>
            <input name="provincia" defaultValue={cetpro.provincia} className="input mt-1" required />
          </div>
          <div className="md:col-span-2">
            <button className="btn-primary" type="submit">
              <Save className="h-4 w-4" />
              Guardar cambios
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
