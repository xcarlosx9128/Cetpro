"use client";

import { Check, Copy, Download } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

export function QrPanel({
  estudianteId,
  publicUrl
}: {
  estudianteId: string;
  publicUrl: string;
}) {
  const [copied, setCopied] = useState(false);
  const qrSrc = `/api/qr/${estudianteId}`;

  async function copyUrl() {
    await navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="surface p-5 sm:p-6">
        <Image
          src={qrSrc}
          alt="Codigo QR de verificacion publica"
          width={800}
          height={800}
          unoptimized
          className="mx-auto aspect-square w-full max-w-80 rounded-xl border border-ink-200 bg-white p-2 shadow-card"
        />
      </div>
      <div className="surface flex flex-col justify-center p-5 sm:p-6">
        <p className="eyebrow">Verificación pública</p>
        <h2 className="mt-1.5 text-lg font-bold text-ink-900">Enlace público del estudiante</h2>
        <p className="mt-3 break-all rounded-lg border border-ink-100 bg-ink-50 p-3.5 font-mono text-sm leading-6 text-ink-700">{publicUrl}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={copyUrl} className="btn-secondary">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copiado" : "Copiar enlace"}
          </button>
          <a href={qrSrc} download={`qr-${estudianteId}.png`} className="btn-primary">
            <Download className="h-4 w-4" />
            Descargar PNG
          </a>
        </div>
      </div>
    </div>
  );
}
