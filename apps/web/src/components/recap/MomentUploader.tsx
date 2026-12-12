'use client';
import { useRef, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { dayKey, type Artist, type Performance } from '@redirect/shared';
import { api } from '@/lib/api';
import { clock, errorMessage } from '@/lib/format';
import { Select } from '@/components/ui/Field';

/** When the photo was taken: the file's date if it is on this day, otherwise 22:00 that day. */
function takenAt(file: File, day: string): string {
  if (file.lastModified && dayKey(new Date(file.lastModified).toISOString()) === day) return new Date(file.lastModified).toISOString();
  return new Date(`${day}T22:00:00`).toISOString();
}

/** Drop zone / file picker for the day's photos. Uploads one by one and reports progress. */
export function MomentUploader({
  eventId,
  day,
  nextSort,
  performances,
  artists,
  onUploaded,
}: {
  eventId: string;
  day: string;
  nextSort: number;
  performances: Performance[];
  artists: Map<string, Artist>;
  onUploaded: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [performanceId, setPerformanceId] = useState('');
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [over, setOver] = useState(false);
  const dayPerformances = performances.filter((p) => dayKey(p.starts_at) === day).sort((a, b) => a.starts_at.localeCompare(b.starts_at));

  async function upload(files: File[]) {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (!images.length) {
      if (files.length) toast.error('Only image files can be added.');
      return;
    }
    setProgress({ done: 0, total: images.length });
    let ok = 0;
    for (const [i, file] of images.entries()) {
      try {
        await api.recap.uploadMoment(
          eventId,
          { performance_id: performanceId || null, caption: null, taken_at: takenAt(file, day), is_highlight: false, sort: nextSort + i },
          file,
        );
        ok++;
      } catch (e) {
        toast.error(`${file.name}: ${errorMessage(e)}`);
      }
      setProgress({ done: i + 1, total: images.length });
    }
    setProgress(null);
    if (ok) toast.success(ok === 1 ? 'Photo added' : `${ok} photos added`);
    onUploaded();
  }

  const busy = !!progress;
  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        aria-label="Add photos"
        onClick={() => !busy && input.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !busy && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!busy) void upload(Array.from(e.dataTransfer.files));
        }}
        className={`grid cursor-pointer place-items-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition ${
          over ? 'border-neon bg-neon/10' : 'border-line/70 bg-night/40 hover:border-dim'
        } ${busy ? 'cursor-wait opacity-70' : ''}`}
      >
        <ImagePlus className="size-7 text-neon" />
        <p className="mt-2 font-semibold text-ink">{busy ? `Uploading ${progress.done}/${progress.total}…` : 'Drop photos here or click to pick'}</p>
        <p className="mt-1 text-xs text-dim">JPG or PNG, several at once. They land at the end of the grid.</p>
        <input
          ref={input}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void upload(Array.from(e.target.files ?? []));
            e.target.value = '';
          }}
        />
      </div>
      <label className="flex items-center gap-3 text-sm text-muted">
        <span className="shrink-0">From the set of</span>
        <div className="flex-1">
          <Select value={performanceId} onChange={(e) => setPerformanceId(e.target.value)}>
            <option value="">No set (crowd, venue…)</option>
            {dayPerformances.map((p) => (
              <option key={p.id} value={p.id}>
                {clock(p.starts_at)} · {artists.get(p.artist_id)?.name ?? 'Unknown artist'}
              </option>
            ))}
          </Select>
        </div>
      </label>
    </div>
  );
}
