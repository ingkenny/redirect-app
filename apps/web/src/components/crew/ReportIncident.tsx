'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Camera, MapPin, Send, X } from 'lucide-react';
import { INCIDENT_CATEGORIES, type Incident, type IncidentCategory, type Point } from '@redirect/shared';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { errorMessage, titleCase } from '@/lib/format';
import { keys } from '@/lib/keys';
import { usePois, useZones } from '@/lib/queries';
import { VenueCanvas } from '@/components/map/VenueCanvas';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Field, Select, Textarea } from '@/components/ui/Field';

/** Report form for leads and staff: category, what happened, where (click the map), optional photo. */
export function ReportIncident() {
  const { event } = useEvent();
  const qc = useQueryClient();
  const pois = usePois().data ?? [];
  const zones = useZones().data ?? [];
  const [category, setCategory] = useState<IncidentCategory>(INCIDENT_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [spot, setSpot] = useState<Point | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);

  const report = useMutation({
    mutationFn: () => api.incidents.reportIncident(event.id, { category, description, x: spot?.x ?? null, y: spot?.y ?? null }, photo),
    onSuccess: (incident) => {
      qc.setQueryData<Incident[]>(keys.incidents(event.id), (old) => (old ? [incident, ...old.filter((i) => i.id !== incident.id)] : old));
      toast.success('Reported. HQ sees it now; AI triage follows in a few seconds.');
      setDescription('');
      setSpot(null);
      setPhoto(null);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const tooShort = description.trim().length < 3;

  return (
    <Card className="h-fit">
      <CardHeader title="Report an incident" subtitle="Goes straight to HQ and your lead." />
      <form
        className="space-y-4 px-6 pb-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!tooShort) report.mutate();
        }}
      >
        <Field label="What kind">
          <Select value={category} onChange={(e) => setCategory(e.target.value as IncidentCategory)}>
            {INCIDENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {titleCase(c)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="What happened">
          <Textarea
            rows={3}
            value={description}
            maxLength={1000}
            placeholder="e.g. Fan fainted near the Main Stage barrier, conscious, needs medics."
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <div>
          <p className="mb-1.5 flex items-center justify-between text-sm font-semibold text-muted">
            <span className="flex items-center gap-1.5">
              <MapPin className="size-4 text-neon" aria-hidden /> Where {spot ? '' : '(click the map)'}
            </span>
            {spot && (
              <button type="button" onClick={() => setSpot(null)} className="text-xs text-dim hover:text-ink">
                Clear
              </button>
            )}
          </p>
          <VenueCanvas
            pois={pois}
            zones={zones}
            marker={spot}
            onMapClick={setSpot}
            cursor="crosshair"
            poiStyle={() => ({ dim: true, size: 12 })}
            zoneStyle={() => ({ opacity: 0.06, label: null })}
            className="rounded-2xl"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-raised/80 px-4 py-2 text-sm font-semibold text-ink ring-1 ring-line hover:bg-raised">
            <Camera className="size-4 text-magenta" aria-hidden />
            {photo ? 'Change photo' : 'Add photo'}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          </label>
          {photo && (
            <span className="flex min-w-0 items-center gap-1 text-xs text-dim">
              <span className="max-w-40 truncate">{photo.name}</span>
              <button type="button" aria-label="Remove photo" onClick={() => setPhoto(null)} className="hover:text-ink">
                <X className="size-3.5" />
              </button>
            </span>
          )}
        </div>
        <Button type="submit" variant="accent" size="lg" className="w-full" loading={report.isPending} disabled={tooShort}>
          <Send className="size-4" /> Send report
        </Button>
      </form>
    </Card>
  );
}
