import { FileSearch2 } from "lucide-react";

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-ink-300 bg-white/80 px-6 py-10 text-center shadow-card">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-ink-100 text-ink-400 ring-1 ring-inset ring-ink-200">
        <FileSearch2 className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-base font-bold text-ink-900">{title}</h2>
      {description ? <p className="mx-auto mt-1.5 max-w-lg text-sm leading-6 text-ink-500">{description}</p> : null}
    </div>
  );
}
