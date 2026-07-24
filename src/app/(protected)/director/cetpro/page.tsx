import { Rol } from "@prisma/client";
import { AlertCircle, ImageUp, Save } from "lucide-react";
import Image from "next/image";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { updateOwnCetpro } from "@/server/actions/director";

type Props = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

const errorMessages: Record<string, string> = {
  "logo-invalido": "Selecciona un logo válido en formato JPG o PNG.",
  "logo-muy-grande": "El logo supera el tamaño máximo permitido de 5 MB."
};

export default async function DirectorCetproPage({ searchParams }: Props) {
  const user = await requireUser([Rol.DIRECTOR]);
  if (!user.cetproId) notFound();
  const params = (await searchParams) ?? {};
  const error = typeof params.error === "string" ? params.error : "";

  const cetpro = await prisma.cetpro.findUnique({
    where: { id: user.cetproId },
    include: { ugel: true }
  });
  if (!cetpro) notFound();

  return (
    <>
      <PageHeader title="Mi CETPRO" description="Configuracion institucional del CETPRO asignado." />
      {errorMessages[error] ? (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-800" role="alert">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{errorMessages[error]}</p>
        </div>
      ) : null}
      <section className="rounded-lg border border-ink-100 bg-white p-4 shadow-soft">
        <form action={updateOwnCetpro} encType="multipart/form-data" className="grid gap-4 md:grid-cols-2">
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
          <div className="md:col-span-2 rounded-xl border border-ink-200 bg-ink-50/60 p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-200 bg-white">
                {cetpro.logoUrl ? (
                  <Image
                    src={cetpro.logoUrl}
                    alt={`Logo de ${cetpro.nombre}`}
                    fill
                    sizes="128px"
                    className="object-contain p-2"
                    unoptimized
                  />
                ) : (
                  <ImageUp className="h-10 w-10 text-ink-300" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <label className="label" htmlFor="cetpro-logo">Logo institucional</label>
                <input
                  id="cetpro-logo"
                  name="logo"
                  type="file"
                  accept="image/jpeg,image/png"
                  className="input mt-1 file:mr-3 file:rounded-md file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-700"
                />
                <p className="mt-2 text-xs leading-5 text-ink-500">
                  JPG o PNG de hasta 5 MB. Se usará en el lado izquierdo de los títulos y certificados modulares. Para un mejor resultado, usa un PNG con fondo transparente.
                </p>
              </div>
            </div>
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
