'use client';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Film, Images, Smartphone } from 'lucide-react';
import { dayKey, type Moment, type MomentUpdate, type Recap } from '@redirect/shared';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { dayLabel, errorMessage } from '@/lib/format';
import { keys } from '@/lib/keys';
import { byId, useArtists, usePerformances } from '@/lib/queries';
import { Card, CardHeader } from '@/components/ui/Card';
import { BigStat } from '@/components/ui/BigStat';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState, QueryState } from '@/components/ui/States';
import { MomentGrid } from '@/components/recap/MomentGrid';
import { MomentUploader } from '@/components/recap/MomentUploader';
import { RecapEditor, type RecapDraft } from '@/components/recap/RecapEditor';
import { RecapPreview } from '@/components/recap/RecapPreview';

/** Every calendar day of the event, plus any day that already has a recap. */
function eventDays(startsAt: string, endsAt: string, recaps: Recap[]): string[] {
  const days = new Set<string>();
  const end = new Date(endsAt).getTime();
  for (let t = new Date(startsAt).getTime(); t <= end; t += 24 * 60 * 60 * 1000) days.add(dayKey(new Date(t).toISOString()));
  days.add(dayKey(endsAt));
  for (const r of recaps) days.add(r.day);
  return [...days].sort();
}

const sameSlides = (a: Recap, d: RecapDraft) => a.title === d.title && JSON.stringify(a.slides) === JSON.stringify(d.slides);

export default function RecapPage() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const recapsQ = useQuery({ queryKey: keys.recaps(event.id), queryFn: () => api.recap.listRecaps(event.id) });
  const recaps = recapsQ.data ?? [];
  const days = eventDays(event.starts_at, event.ends_at, recaps);
  const today = dayKey(new Date().toISOString());
  const fallbackDay = days.includes(today) ? today : (recaps.map((r) => r.day).sort().at(-1) ?? days[0] ?? today);
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const day = pickedDay ?? fallbackDay;

  const momentsQ = useQuery({ queryKey: keys.moments(event.id, day), queryFn: () => api.recap.listMoments(event.id, { day }) });
  const moments = [...(momentsQ.data ?? [])].sort((a, b) => a.sort - b.sort);
  const momentMap = byId(moments);
  const performances = usePerformances().data ?? [];
  const artists = byId(useArtists().data);
  const perfMap = byId(performances);

  const recap = recaps.find((r) => r.day === day) ?? null;
  // Local edits live here until saved; switching day or saving drops them.
  const [draft, setDraft] = useState<RecapDraft | null>(null);
  const current: RecapDraft | null = recap ? (draft && draft.recapId === recap.id ? draft : { recapId: recap.id, title: recap.title, slides: recap.slides }) : null;
  const dirty = !!(recap && current && !sameSlides(recap, current));
  const inRecap = new Set(current?.slides.map((s) => s.moment_id) ?? []);

  const refreshMoments = () => qc.invalidateQueries({ queryKey: keys.moments(event.id, day) });
  const refreshRecaps = () => qc.invalidateQueries({ queryKey: keys.recaps(event.id) });

  const updateMoment = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: MomentUpdate }) => api.recap.updateMoment(id, patch),
    onMutate: ({ id, patch }) => {
      const key = keys.moments(event.id, day);
      const before = qc.getQueryData<Moment[]>(key);
      qc.setQueryData<Moment[]>(key, (list) => list?.map((m) => (m.id === id ? ({ ...m, ...patch } as Moment) : m)));
      return { before, key };
    },
    onError: (e, _, ctx) => {
      if (ctx?.before) qc.setQueryData(ctx.key, ctx.before);
      toast.error(errorMessage(e));
    },
    onSettled: refreshMoments,
  });

  // Swap `sort` with the neighbour; two writes, shown at once.
  const move = useMutation({
    mutationFn: async ({ a, b }: { a: Moment; b: Moment }) => {
      await api.recap.updateMoment(a.id, { sort: b.sort });
      await api.recap.updateMoment(b.id, { sort: a.sort });
    },
    onMutate: ({ a, b }) => {
      const key = keys.moments(event.id, day);
      const before = qc.getQueryData<Moment[]>(key);
      qc.setQueryData<Moment[]>(key, (list) => list?.map((m) => (m.id === a.id ? { ...m, sort: b.sort } : m.id === b.id ? { ...m, sort: a.sort } : m)));
      return { before, key };
    },
    onError: (e, _, ctx) => {
      if (ctx?.before) qc.setQueryData(ctx.key, ctx.before);
      toast.error(errorMessage(e));
    },
    onSettled: refreshMoments,
  });

  const [deleting, setDeleting] = useState<Moment | null>(null);
  const remove = useMutation({
    mutationFn: (m: Moment) => api.recap.deleteMoment(m.id),
    onSuccess: (_, m) => {
      setDeleting(null);
      refreshMoments();
      if (current && inRecap.has(m.id)) {
        setDraft({ ...current, slides: current.slides.filter((s) => s.moment_id !== m.id) });
        toast.success('Photo deleted. Its slide was taken out of the recap: save to keep the change.');
      } else toast.success('Photo deleted');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const save = useMutation({
    mutationFn: (d: RecapDraft) => api.recap.updateRecap(d.recapId, { title: d.title.trim(), slides: d.slides.map((s) => ({ ...s, ai_caption: s.ai_caption.trim() })) }),
    onSuccess: () => {
      setDraft(null);
      refreshRecaps();
      toast.success('Recap saved');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const [confirmPublish, setConfirmPublish] = useState(false);
  const publish = useMutation({
    mutationFn: async (d: RecapDraft) => {
      if (dirty) await api.recap.updateRecap(d.recapId, { title: d.title.trim(), slides: d.slides.map((s) => ({ ...s, ai_caption: s.ai_caption.trim() })) });
      return api.recap.publishRecap(d.recapId);
    },
    onSuccess: () => {
      setConfirmPublish(false);
      setDraft(null);
      refreshRecaps();
      toast.success('Recap published. Fans get a notification.');
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const setName = (m: Moment) => {
    const p = m.performance_id ? perfMap.get(m.performance_id) : undefined;
    return p ? (artists.get(p.artist_id)?.name ?? null) : null;
  };
  const busyId = updateMoment.isPending ? (updateMoment.variables?.id ?? null) : remove.isPending ? (remove.variables?.id ?? null) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="After the show"
        title="About last night"
        subtitle="Pick the night’s best photos, write the story and publish it. Every fan gets it on their phone."
        actions={
          <div className="flex gap-6 text-right">
            <BigStat value={moments.length} label="photos" color="#1EC8FF" />
            <BigStat value={moments.filter((m) => m.is_highlight).length} label="highlights" color="#FFD23D" />
            <BigStat value={current?.slides.length ?? 0} label="slides" color="#FF2BD6" />
          </div>
        }
      />

      <Segmented
        label="Day"
        value={day}
        onChange={(d) => {
          setPickedDay(d);
          setDraft(null);
        }}
        options={days.map((d) => {
          const r = recaps.find((x) => x.day === d);
          return { value: d, label: `${dayLabel(d)}${r ? (r.status === 'published' ? ' · live' : ' · draft') : ''}` };
        })}
      />

      <QueryState query={recapsQ} loadingLabel="Loading recaps…">
        {() => (
          <div className="grid items-start gap-5 xl:grid-cols-5">
            <div className="space-y-5 xl:col-span-3">
              <Card>
                <CardHeader title="Recap" subtitle={recap ? 'Title and slides, in the order fans see them' : undefined} icon={<Film className="size-4" />} />
                <div className="px-5 pb-5">
                  {recap && current ? (
                    <RecapEditor
                      recap={recap}
                      draft={current}
                      moments={momentMap}
                      dirty={dirty}
                      saving={save.isPending}
                      publishing={publish.isPending}
                      onChange={setDraft}
                      onSave={() => save.mutate(current)}
                      onReset={() => setDraft(null)}
                      onPublish={() => setConfirmPublish(true)}
                    />
                  ) : (
                    <EmptyState title={`No recap for ${dayLabel(day)} yet`} icon={<Film className="size-7" />}>
                      Creating a new recap from the dashboard is not available yet. You can already upload and caption the photos for this day.
                    </EmptyState>
                  )}
                </div>
              </Card>

              <Card>
                <CardHeader title="Photos of the day" subtitle="Star the highlights, write captions, put them in order" icon={<Images className="size-4" />} />
                <div className="space-y-5 px-5 pb-5">
                  <MomentUploader
                    eventId={event.id}
                    day={day}
                    nextSort={moments.reduce((m, x) => Math.max(m, x.sort), 0) + 1}
                    performances={performances}
                    artists={artists}
                    onUploaded={refreshMoments}
                  />
                  <QueryState query={momentsQ} loadingLabel="Loading photos…">
                    {() =>
                      moments.length === 0 ? (
                        <EmptyState title="No photos for this day" icon={<Images className="size-7" />} />
                      ) : (
                        <MomentGrid
                          moments={moments}
                          setName={setName}
                          inRecap={inRecap}
                          busyId={busyId}
                          onHighlight={(m) => updateMoment.mutate({ id: m.id, patch: { is_highlight: !m.is_highlight } })}
                          onCaption={(m, caption) => updateMoment.mutate({ id: m.id, patch: { caption } })}
                          onMove={(m, dir) => {
                            const i = moments.findIndex((x) => x.id === m.id);
                            const other = moments[i + dir];
                            if (other) move.mutate({ a: m, b: other });
                          }}
                          onDelete={setDeleting}
                          onToggleRecap={
                            current
                              ? (m) =>
                                  setDraft({
                                    ...current,
                                    slides: inRecap.has(m.id)
                                      ? current.slides.filter((s) => s.moment_id !== m.id)
                                      : [...current.slides, { moment_id: m.id, ai_caption: m.caption ?? '' }],
                                  })
                              : null
                          }
                        />
                      )
                    }
                  </QueryState>
                </div>
              </Card>
            </div>

            <Card className="xl:sticky xl:top-6 xl:col-span-2">
              <CardHeader title="Fan preview" subtitle="Unsaved edits included · tap the sides to move" icon={<Smartphone className="size-4" />} />
              <div className="px-5 pb-6">
                {current ? (
                  <RecapPreview title={current.title} slides={current.slides.map((s) => ({ moment: momentMap.get(s.moment_id), text: s.ai_caption }))} />
                ) : (
                  <p className="text-sm text-dim">The preview appears once this day has a recap.</p>
                )}
              </div>
            </Card>
          </div>
        )}
      </QueryState>

      <ConfirmDialog
        open={!!deleting}
        title="Delete this photo?"
        description={deleting && inRecap.has(deleting.id) ? 'It is also taken out of the recap.' : 'It is removed from the photo list for good.'}
        confirmLabel="Delete"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
        onClose={() => setDeleting(null)}
      />

      <ConfirmDialog
        open={confirmPublish}
        title={`Publish “${current?.title || 'this recap'}”?`}
        description={`${dirty ? 'Your unsaved edits are saved first. ' : ''}Every fan with the app gets a “Your About Last Night is ready” notification. This happens once.`}
        confirmLabel="Publish"
        loading={publish.isPending}
        onConfirm={() => current && publish.mutate(current)}
        onClose={() => setConfirmPublish(false)}
      />
    </div>
  );
}
