import type { ReactNode } from 'react';

/** Page title block: eyebrow, big neon headline, subtitle. */
export function PageHeader({
  title,
  eyebrow,
  subtitle,
  actions,
}: {
  title: string;
  eyebrow?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {eyebrow && <p className="font-title mb-2 text-xl text-ink">{eyebrow}</p>}
        <h1 className="font-display neon-text line-reveal text-5xl sm:text-6xl">
          <span>{title}</span>
        </h1>
        {subtitle && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
