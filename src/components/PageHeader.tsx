/** Cabeçalho padrão das páginas internas. */
export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="eternal-page-header mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-9">
      <div>
        <h1 className="eternal-page-title text-3xl font-bold tracking-[-.035em] text-foreground sm:text-4xl">{title}</h1>
        {subtitle ? <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

/** Título de seção com link opcional. */
export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="eternal-section-heading mb-5 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">{children}</h2>
      {action}
    </div>
  );
}
