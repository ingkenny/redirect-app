import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const control =
  'w-full rounded-xl border-[1.5px] border-line bg-night/70 px-3.5 text-sm text-ink transition-[border-color,box-shadow] duration-150 placeholder:text-dim/70 hover:border-dim/70 focus:border-neon focus:outline-none focus:ring-2 focus:ring-neon/25 disabled:opacity-50';

/**
 * Label + control + hint/error. Use `group` when the content is several buttons
 * (a <label> would forward stray clicks to its first button).
 */
export function Field({
  label,
  hint,
  error,
  children,
  className = '',
  group = false,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  className?: string;
  group?: boolean;
}) {
  const Tag = group ? 'div' : 'label';
  return (
    <Tag className={`block space-y-1.5 ${className}`} {...(group ? { role: 'group' } : {})}>
      <span className="block text-[13px] font-medium text-muted">{label}</span>
      {children}
      {error ? <span className="block text-xs text-bad">{error}</span> : hint ? <span className="block text-xs text-dim">{hint}</span> : null}
    </Tag>
  );
}

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${control} h-10 ${className}`} {...rest} />;
}

export function Textarea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${control} py-2 ${className}`} {...rest} />;
}

export function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${control} h-10 ${className}`} {...rest}>
      {children}
    </select>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm select-none">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-colors ${checked ? 'bg-neon' : 'bg-line'}`}
      >
        <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
      {label}
    </label>
  );
}
