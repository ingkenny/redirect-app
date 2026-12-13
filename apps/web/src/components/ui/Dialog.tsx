'use client';
import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

type Props = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** 'side' renders a drawer from the right. */
  variant?: 'center' | 'side';
  width?: string;
};

export function Dialog({ open, onClose, title, description, children, footer, variant = 'center', width }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const side = variant === 'side';
  return (
    <div className={`overlay-enter fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm ${side ? 'justify-end' : 'items-center justify-center p-4'}`} onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal
        onMouseDown={(e) => e.stopPropagation()}
        className={`dialog-enter flex flex-col border-line bg-panel shadow-2xl shadow-black/60 ${
          side ? `h-full border-l-2 ${width ?? 'w-full max-w-xl'}` : `max-h-[90vh] rounded-2xl border-2 ${width ?? 'w-full max-w-lg'}`
        }`}
      >
        <div aria-hidden className={`bg-sunset h-1.5 shrink-0 ${side ? '' : 'rounded-t-2xl'}`} />
        <header className="flex items-start justify-between gap-4 border-b border-line/60 px-6 py-4">
          <div>
            <h2 className="tri font-title text-xl">{title}</h2>
            {description && <p className="mt-1 text-sm text-dim">{description}</p>}
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-dim transition-colors hover:bg-white/[0.06] hover:text-ink">
            <X className="size-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <footer className="flex justify-end gap-2 border-t border-line/60 px-6 py-4">{footer}</footer>}
      </div>
    </div>
  );
}
