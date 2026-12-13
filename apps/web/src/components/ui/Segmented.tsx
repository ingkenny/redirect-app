'use client';

type Option<T extends string> = { value: T; label: string; color?: string };

/** A row of mutually exclusive buttons (queue level, status, filters). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  size = 'md',
  disabled,
  label,
}: {
  value: T | null;
  options: Option<T>[];
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border border-line bg-night p-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => !active && onChange(o.value)}
            className={`rounded-md font-medium whitespace-nowrap transition-colors duration-200 disabled:opacity-50 ${
              size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
            } ${active ? 'text-night' : 'text-muted hover:text-ink'}`}
            style={active ? { background: o.color ?? '#39FF14' } : undefined}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
