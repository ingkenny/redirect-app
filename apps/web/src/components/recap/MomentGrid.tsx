'use client';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, Star, Trash2 } from 'lucide-react';
import type { Moment } from '@redirect/shared';
import { clock } from '@/lib/format';
import { Button } from '@/components/ui/Button';

function CaptionInput({ moment, onSave }: { moment: Moment; onSave: (caption: string | null) => void }) {
  const [value, setValue] = useState(moment.caption ?? '');
  useEffect(() => setValue(moment.caption ?? ''), [moment.caption]);
  return (
    <input
      aria-label="Caption"
      placeholder="Add a caption"
      maxLength={200}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => {
        const next = value.trim() || null;
        if (next !== (moment.caption ?? null)) onSave(next);
      }}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      className="w-full rounded-lg bg-transparent px-1 py-0.5 text-sm text-ink outline-none placeholder:text-dim focus:bg-raised/80 focus:ring-1 focus:ring-neon"
    />
  );
}

/** The day's photos in `sort` order: highlight, caption, reorder, delete, add to the recap. */
export function MomentGrid({
  moments,
  setName,
  inRecap,
  busyId,
  onHighlight,
  onCaption,
  onMove,
  onDelete,
  onToggleRecap,
}: {
  moments: Moment[];
  setName: (m: Moment) => string | null;
  inRecap: Set<string>;
  busyId: string | null;
  onHighlight: (m: Moment) => void;
  onCaption: (m: Moment, caption: string | null) => void;
  onMove: (m: Moment, dir: -1 | 1) => void;
  onDelete: (m: Moment) => void;
  /** null when the day has no recap to add slides to. */
  onToggleRecap: ((m: Moment) => void) | null;
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {moments.map((m, i) => {
        const added = inRecap.has(m.id);
        const set = setName(m);
        return (
          <li key={m.id} className={`overflow-hidden rounded-2xl bg-night/60 ring-1 transition ${added ? 'ring-neon/70' : 'ring-line/50'} ${busyId === m.id ? 'opacity-60' : ''}`}>
            <div className="relative">
              <img src={m.photo_url} alt={m.caption ?? 'Festival moment'} className="aspect-[4/5] w-full object-cover" loading="lazy" />
              <button
                type="button"
                aria-label={m.is_highlight ? 'Remove highlight' : 'Mark as highlight'}
                aria-pressed={m.is_highlight}
                onClick={() => onHighlight(m)}
                className={`absolute top-2 left-2 grid size-9 place-items-center rounded-full backdrop-blur transition ${
                  m.is_highlight ? 'bg-warn text-night' : 'bg-night/70 text-muted hover:text-ink'
                }`}
              >
                <Star className="size-4" fill={m.is_highlight ? 'currentColor' : 'none'} />
              </button>
              <span className="absolute top-2 right-2 rounded-full bg-night/75 px-2.5 py-1 font-display text-sm text-neon tabular-nums backdrop-blur">{clock(m.taken_at)}</span>
              {set && <span className="absolute bottom-2 left-2 max-w-[85%] truncate rounded-full bg-magenta/85 px-2.5 py-1 text-xs font-semibold text-white">{set}</span>}
            </div>
            <div className="space-y-2 p-3">
              <CaptionInput moment={m} onSave={(c) => onCaption(m, c)} />
              <div className="flex items-center gap-1">
                <Button size="sm" variant="ghost" aria-label="Move earlier" disabled={i === 0} onClick={() => onMove(m, -1)}>
                  <ArrowLeft className="size-3.5" />
                </Button>
                <Button size="sm" variant="ghost" aria-label="Move later" disabled={i === moments.length - 1} onClick={() => onMove(m, 1)}>
                  <ArrowRight className="size-3.5" />
                </Button>
                <Button size="sm" variant="ghost" aria-label="Delete photo" onClick={() => onDelete(m)}>
                  <Trash2 className="size-3.5" />
                </Button>
                {onToggleRecap && (
                  <Button size="sm" variant={added ? 'secondary' : 'primary'} className="ml-auto" onClick={() => onToggleRecap(m)}>
                    {added ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
                    {added ? 'In recap' : 'Add to recap'}
                  </Button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
