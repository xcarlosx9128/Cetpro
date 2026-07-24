"use client";

import { Archive, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  href: string;
  label: string;
  loadingLabel?: string;
};

function downloadName(header: string | null) {
  const match = header?.match(/filename="?([^";]+)"?/i);
  return match?.[1] ?? "certificados_modulares.zip";
}

export function ZipDownloadButton({ href, label, loadingLabel = "Preparando carpeta..." }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(href, { cache: "no-store" });
      const contentType = response.headers.get("Content-Type") ?? "";

      if (!response.ok) throw new Error("No se pudo preparar la carpeta.");
      if (!contentType.includes("application/zip")) {
        const destination = new URL(response.url);
        router.push(`${destination.pathname}${destination.search}`);
        router.refresh();
        return;
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = downloadName(response.headers.get("Content-Disposition"));
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo preparar la carpeta.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button type="button" className="btn-primary" onClick={download} disabled={loading}>
        {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
        {loading ? loadingLabel : label}
      </button>
      {error ? <p className="text-xs font-semibold text-red-600" role="alert">{error}</p> : null}
    </div>
  );
}
