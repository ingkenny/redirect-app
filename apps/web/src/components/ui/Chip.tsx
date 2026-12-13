'use client';
import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

/** Toggleable pill (roles, teams, zones). */
export function Chip({
  selected,
  onClick,
  children,
  color,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  color?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold ring-[1.5px] ring-inset transition-[background-color,color,box-shadow,transform] duration-200 active:scale-95 ${
        selected ? 'bg-ink text-night ring-ink' : 'bg-night/60 text-muted ring-line hover:text-ink hover:ring-dim'
      }`}
    >
      {color && <span aria-hidden className="size-2.5 rounded-full" style={{ background: color }} />}
      {children}
      {selected && <Check className="size-3.5" aria-hidden />}
    </button>
  );
}
