import type { ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
type Size = 'sm' | 'md' | 'lg';

// Tactile pills: lit top edge, dark bottom edge, neon glow.
const VARIANT: Record<Variant, string> = {
  primary:
    'sheen bg-neon text-night shadow-[inset_0_1px_0_rgb(255_255_255/0.5),inset_0_-1px_0_rgb(0_0_0/0.18),0_0_22px_-4px_rgb(57_255_20/0.7)] hover:bg-[#5cff3d] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.5),inset_0_-1px_0_rgb(0_0_0/0.18),0_0_28px_-2px_rgb(57_255_20/0.8)]',
  accent:
    'sheen bg-magenta text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-1px_0_rgb(0_0_0/0.2),0_0_22px_-4px_rgb(255_43_214/0.7)] hover:brightness-110 hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.35),inset_0_-1px_0_rgb(0_0_0/0.2),0_0_28px_-2px_rgb(255_43_214/0.8)]',
  secondary:
    'bg-raised/80 text-ink ring-1 ring-inset ring-line shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] hover:bg-raised hover:ring-dim/70',
  ghost: 'text-muted hover:text-ink hover:bg-raised/70',
  danger: 'bg-bad/15 text-bad ring-1 ring-inset ring-bad/50 hover:bg-bad/25 hover:shadow-[0_12px_28px_-14px_rgb(255_90_110/0.5)]',
};

const SIZE: Record<Size, string> = {
  sm: 'h-8 px-4 text-[11px] gap-1.5',
  md: 'h-10 px-5 text-xs gap-2',
  lg: 'h-12 px-7 text-[13px] gap-2',
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

export function Button({
  variant = 'secondary',
  size = 'md',
  loading,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-extrabold tracking-[0.05em] uppercase transition-[transform,background-color,box-shadow,filter,color] duration-200 ease-out hover:-translate-y-px active:translate-y-0 active:scale-[0.98] disabled:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
