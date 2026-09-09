"use client";

import { Camera, ImagePlus, LoaderCircle, Save, Upload, UserRound, X } from "lucide-react";
import Image from "next/image";
import { ChangeEvent, useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

import { updateStudentPhoto } from "@/server/actions/director";

type Props = {
  estudianteId: string;
  estudianteNombre: string;
  fotoUrl?: string | null;
  returnTo: string;
};

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className="btn-primary" disabled={pending}>
      {pending ? (
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        <Save className="h-4 w-4" aria-hidden="true" />
      )}
      {pending ? "Actualizando..." : "Guardar foto"}
    </button>
  );
}

function PhotoPreview({
  src,
  alt,
  emptyLabel
}: {
  src?: string | null;
  alt: string;
  emptyLabel: string;
}) {
  return (
    <div className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-xl border border-ink-200 bg-ink-50">
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(max-width: 640px) 45vw, 190px"
          className="object-cover"
          unoptimized
        />
      ) : (
        <div className="flex flex-col items-center gap-2 px-3 text-center text-ink-400">
          <UserRound className="h-9 w-9" aria-hidden="true" />
          <span className="text-xs font-semibold">{emptyLabel}</span>
        </div>
      )}
    </div>
  );
}

export function StudentPhotoButton({
  estudianteId,
  estudianteNombre,
  fotoUrl,
  returnTo
}: Props) {
  const [open, setOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedName, setSelectedName] = useState("");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const reactId = useId();
  const titleId = `${reactId}-student-photo-title`;
  const descriptionId = `${reactId}-student-photo-description`;
  const inputId = `${reactId}-student-photo-input`;
  const hasPhoto = Boolean(fotoUrl);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const triggerElement = triggerRef.current;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      triggerElement?.focus();
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function close() {
    setOpen(false);
    setPreviewUrl(null);
    setSelectedName("");
  }

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setSelectedName(file?.name ?? "");
    setPreviewUrl(file && ["image/jpeg", "image/png"].includes(file.type) ? URL.createObjectURL(file) : null);
  }

  function trapFocus(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      )
    ).filter((element) => !element.hasAttribute("hidden"));
    const first = focusable[0];
    const last = focusable.at(-1);
    if (!first || !last) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="btn-secondary"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        {hasPhoto ? <Camera className="h-4 w-4" aria-hidden="true" /> : <ImagePlus className="h-4 w-4" aria-hidden="true" />}
        {hasPhoto ? "Cambiar foto" : "Agregar foto"}
      </button>

      {open ? (
        <div
          className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-ink-950/65 p-3 backdrop-blur-sm sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            className="modal-panel flex max-h-[calc(100vh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onKeyDown={trapFocus}
          >
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-ink-200 px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="icon-tile hidden sm:inline-flex">
                  <Camera className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="eyebrow">Fotografía del estudiante</p>
                  <h2 id={titleId} className="mt-1 text-xl font-bold tracking-tight text-ink-900">
                    {hasPhoto ? "Cambiar foto" : "Agregar foto"}
                  </h2>
                  <p id={descriptionId} className="mt-1 text-sm text-ink-500">
                    {estudianteNombre}
                  </p>
                </div>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                className="shrink-0 rounded-lg p-2 text-ink-500 transition hover:bg-ink-100 hover:text-ink-900"
                onClick={close}
                aria-label="Cerrar modal de foto"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </header>

            <form action={updateStudentPhoto} className="min-h-0 flex-1 overflow-y-auto">
              <input type="hidden" name="id" value={estudianteId} />
              <input type="hidden" name="returnTo" value={returnTo} />

              <div className="space-y-5 bg-ink-50/50 p-4 sm:p-6">
                <div className="grid grid-cols-2 gap-3 sm:gap-5">
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-500">Foto actual</p>
                    <PhotoPreview
                      src={fotoUrl}
                      alt={`Foto actual de ${estudianteNombre}`}
                      emptyLabel="Sin foto registrada"
                    />
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brand-700">Nueva foto</p>
                    <PhotoPreview
                      src={previewUrl}
                      alt={`Vista previa de la nueva foto de ${estudianteNombre}`}
                      emptyLabel="Selecciona una imagen"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-dashed border-brand-300 bg-white p-4">
                  <label className="label" htmlFor={inputId}>Seleccionar archivo</label>
                  <div className="mt-2 flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                      <Upload className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <input
                      id={inputId}
                      name="foto"
                      type="file"
                      accept="image/jpeg,image/png"
                      className="block min-w-0 flex-1 text-sm text-ink-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
                      onChange={selectPhoto}
                      required
                    />
                  </div>
                  <p className="mt-2 text-xs text-ink-500">
                    Solo archivos JPG o PNG de hasta 5 MB.
                    {selectedName ? <span className="ml-1 font-semibold text-ink-700">Seleccionado: {selectedName}</span> : null}
                  </p>
                </div>

                <p className="rounded-xl bg-blue-50 p-3 text-sm leading-5 text-blue-800 ring-1 ring-inset ring-blue-100">
                  Las próximas descargas del certificado o título usarán automáticamente la foto actualizada.
                </p>
              </div>

              <footer className="flex flex-col-reverse gap-2 border-t border-ink-200 bg-white px-4 py-3 sm:flex-row sm:justify-end sm:px-6 sm:py-4">
                <button type="button" className="btn-secondary" onClick={close}>Cancelar</button>
                <SubmitButton />
              </footer>
            </form>
          </section>
        </div>
      ) : null}
    </>
  );
}
