import { PageBackLink } from "@/components/page-back-link";

export function PageHeader({
  title,
  description,
  action
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 border-b border-ink-200 pb-5 xl:flex-row xl:items-end xl:justify-between">
      <div className="min-w-0">
        <PageBackLink />
        <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1.5 max-w-3xl text-sm leading-6 text-ink-500">{description}</p> : null}
      </div>
      {action ? <div className="flex w-full flex-wrap gap-2 xl:w-auto xl:shrink-0 xl:justify-end">{action}</div> : null}
    </div>
  );
}
