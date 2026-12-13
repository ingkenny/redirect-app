import type { HTMLAttributes, ReactNode } from 'react';

export function Card({ className = '', ...rest }: HTMLAttributes<HTMLElement>) {
  return <section className={`poster-panel rounded-2xl ${className}`} {...rest} />;
}

/** Poster-style header: magenta triangle + condensed uppercase title. */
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
    <header className="flex items-start justify-between gap-3 px-6 pt-5 pb-3">
      <div className="min-w-0">
        <h2 className="tri font-title flex items-center truncate text-xl text-ink">
          {title}
          {icon && <span className="ml-2 text-dim">{icon}</span>}
        </h2>
        {subtitle && <p className="mt-1 text-sm leading-relaxed text-dim">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
