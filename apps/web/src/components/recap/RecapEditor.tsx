'use client';
import { ArrowDown, ArrowUp, ImageOff, Send, X } from 'lucide-react';
import type { Moment, Recap, RecapSlide } from '@redirect/shared';
import { timeAgo } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';

export type RecapDraft = { recapId: string; title: string; slides: RecapSlide[] };

/** Title and slides of one recap, written by hand. Slides come from "Add to recap" in the grid. */
export function RecapEditor({
  recap,
  draft,
  moments,
  dirty,
  saving,
  publishing,
  onChange,
  onSave,
  onReset,
  onPublish,
}: {
  recap: Recap;
  draft: RecapDraft;
  moments: Map<string, Moment>;
  dirty: boolean;
  saving: boolean;
  publishing: boolean;
  onChange: (draft: RecapDraft) => void;
  onSave: () => void;
  onReset: () => void;
  onPublish: () => void;
}) {
  const published = recap.status === 'published';
  const setSlides = (slides: RecapSlide[]) => onChange({ ...draft, slides });
  const move = (i: number, dir: -1 | 1) => {
    const next = [...draft.slides];
    [next[i], next[i + dir]] = [next[i + dir]!, next[i]!];
    setSlides(next);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {published ? <Badge tone="ok">Published {timeAgo(recap.published_at)}</Badge> : <Badge tone="warn">Draft</Badge>}
        {dirty && <Badge tone="accent">Unsaved changes</Badge>}
        <div className="ml-auto flex gap-2">
          {dirty && (
            <Button size="sm" variant="ghost" onClick={onReset}>
              Discard
            </Button>
          )}
          <Button size="sm" variant="secondary" loading={saving} disabled={!dirty} onClick={onSave}>
            Save
          </Button>
          {!published && (
            <Button size="sm" variant="accent" loading={publishing} disabled={!draft.slides.length} onClick={onPublish}>
              <Send className="size-3.5" /> Publish
            </Button>
          )}
        </div>
      </div>
      {published && <p className="text-xs text-dim">Fans already have this recap. Saved changes show up the next time they open it.</p>}

      <Field label="Title">
        <Input value={draft.title} maxLength={80} onChange={(e) => onChange({ ...draft, title: e.target.value })} placeholder="Night One: Lights Over the Water" />
      </Field>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-muted">Slides ({draft.slides.length})</p>
        {draft.slides.length === 0 ? (
          <p className="rounded-2xl bg-night/50 p-4 text-sm text-dim ring-1 ring-line/50">Use “Add to recap” on the photos below to build the story.</p>
        ) : (
          <ol className="space-y-2">
            {draft.slides.map((s, i) => {
              const m = moments.get(s.moment_id);
              return (
                <li key={s.moment_id} className="flex gap-3 rounded-2xl bg-night/50 p-2.5 ring-1 ring-line/50">
                  {m ? (
                    <img src={m.photo_url} alt="" className="h-20 w-14 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div className="grid h-20 w-14 shrink-0 place-items-center rounded-lg bg-raised text-dim" title="Photo not in this day's list">
                      <ImageOff className="size-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <Textarea
                      aria-label={`Text of slide ${i + 1}`}
                      rows={2}
                      maxLength={160}
                      value={s.ai_caption}
                      placeholder="What happened in this moment?"
                      onChange={(e) => setSlides(draft.slides.map((x, n) => (n === i ? { ...x, ai_caption: e.target.value } : x)))}
                    />
                  </div>
                  <div className="flex shrink-0 flex-col">
                    <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp className="size-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label="Move down" disabled={i === draft.slides.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDown className="size-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label="Remove slide" onClick={() => setSlides(draft.slides.filter((_, n) => n !== i))}>
                      <X className="size-3.5" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
