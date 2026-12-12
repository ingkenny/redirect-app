import type { HTMLAttributes, ReactNode } from 'react';

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLElement>) {
  return <section className={`rounded-2xl border border-line/70 bg-panel ${className}`} {...rest} />;
}

export function CardHeader({
  title,
  subtitle,
  action,
  icon,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <header className="flex items-start justify-between gap-3 border-b border-line/50 px-5 py-4">
      <div className="flex min-w-0 items-center gap-2.5">
        {icon && <span className="text-dim">{icon}</span>}
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold tracking-wide text-ink uppercase">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-dim">{subtitle}</p>}
        </div>
      </div>
      {action}
    </header>
  );
}
