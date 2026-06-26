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
    <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
      <div className="rounded-lg border border-ink-100 bg-white p-5 shadow-soft">
        <Image
          src={qrSrc}
          alt="Codigo QR de verificacion publica"
          width={800}
          height={800}
          unoptimized
          className="mx-auto aspect-square w-full max-w-80 rounded-md border border-ink-100 bg-white"
        />
      </div>
      <div className="rounded-lg border border-ink-100 bg-white p-5 shadow-soft">
        <h2 className="text-base font-semibold text-ink-900">Enlace publico</h2>
        <p className="mt-2 break-all rounded-md bg-ink-50 p-3 font-mono text-sm text-ink-700">{publicUrl}</p>
        <div className="mt-4 flex flex-wrap gap-2">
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
