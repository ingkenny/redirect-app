'use client';
import { Check } from 'lucide-react';
import { SWATCHES } from '@/lib/format';

/** Row of color dots (teams, zones). */
export function SwatchPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {SWATCHES.map((c) => {
        const active = value.toLowerCase() === c.toLowerCase();
        return (
          <button
            key={c}
            type="button"
            aria-label={`Color ${c}`}
            aria-pressed={active}
            onClick={() => onChange(c)}
            className={`flex size-9 items-center justify-center rounded-full ring-2 transition ${active ? 'ring-ink' : 'ring-transparent hover:ring-dim'}`}
            style={{ background: c, boxShadow: active ? `0 0 14px ${c}` : undefined }}
          >
            {active && <Check className="size-4 text-night" strokeWidth={3} />}
          </button>
        );
      })}
    </div>
  );
}
