'use client';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Camera, CheckCheck, Eye, MapPin, RotateCcw } from 'lucide-react';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  type Incident,
  type IncidentCategory,
  type IncidentSeverity,
  type IncidentUpdate,
  type Team,
} from '@redirect/shared';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { clock, errorMessage, INCIDENT_STATUS_TONE, timeAgo, titleCase } from '@/lib/format';
import { keys } from '@/lib/keys';
import { usePois, useZones } from '@/lib/queries';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, Select } from '@/components/ui/Field';
import { VenueCanvas } from '@/components/map/VenueCanvas';
import { AiSuggestion } from './AiSuggestion';

type Manual = { severity: IncidentSeverity | ''; category: IncidentCategory; team: string };

function manualFrom(i: Incident): Manual {
  return { severity: i.severity ?? '', category: i.category, team: i.assigned_team_id ?? '' };
}

export function IncidentDrawer({
  incident,
  teams,
  reporter,
  onClose,
}: {
  incident: Incident | null;
  teams: Team[];
  reporter: string;
  onClose: () => void;
}) {
  const { event } = useEvent();
  const qc = useQueryClient();
  const pois = usePois().data ?? [];
  const zones = useZones().data ?? [];
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const [manual, setManual] = useState<Manual | null>(incident ? manualFrom(incident) : null);
  const editRef = useRef<HTMLDivElement>(null);

  // Reset the form when another incident opens or this one changes on the server.
  const sig = incident ? `${incident.id}:${incident.severity}:${incident.category}:${incident.assigned_team_id}` : '';
  useEffect(() => {
    setManual(incident ? manualFrom(incident) : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  const update = useMutation({
    mutationFn: ({ patch }: { patch: IncidentUpdate; message: string }) => api.incidents.updateIncident(incident!.id, patch),
    onSuccess: (updated, { message }) => {
      qc.setQueryData<Incident[]>(keys.incidents(event.id), (list) => list?.map((i) => (i.id === updated.id ? updated : i)));
      qc.invalidateQueries({ queryKey: keys.overview(event.id) });
      toast.success(message);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (!incident || !manual) return null;

  const i = incident;
  const s = i.ai_suggestion;
  const dirty = manual.severity !== (i.severity ?? '') || manual.category !== i.category || manual.team !== (i.assigned_team_id ?? '');

  function accept() {
    if (!s) return;
    update.mutate({
      patch: { severity: s.severity, category: s.category, assigned_team_id: s.team_id, status: i.status === 'open' ? 'ack' : i.status },
      message: `AI triage accepted${s.team_id ? `: ${teamMap.get(s.team_id)?.name ?? 'team'} is on it` : ''}.`,
    });
  }

  function editFromSuggestion() {
    if (s) setManual({ severity: s.severity, category: s.category, team: s.team_id ?? '' });
    editRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  const hasLocation = i.x != null && i.y != null;

  return (
    <Dialog
      open
      onClose={onClose}
      variant="side"
      width="w-full max-w-2xl"
      title={
        <span className="flex items-center gap-3">
          {titleCase(i.category)}
          <Badge tone={INCIDENT_STATUS_TONE[i.status]}>{i.status === 'ack' ? 'Acknowledged' : i.status}</Badge>
        </span>
      }
      description={`Reported by ${reporter} at ${clock(i.created_at)} · ${timeAgo(i.created_at)}`}
      footer={
        <>
          {i.status === 'open' && (
            <Button variant="secondary" loading={update.isPending} onClick={() => update.mutate({ patch: { status: 'ack' }, message: 'Incident acknowledged.' })}>
              <Eye className="size-4" /> Acknowledge
            </Button>
          )}
          {i.status !== 'resolved' ? (
            <Button variant="primary" loading={update.isPending} onClick={() => update.mutate({ patch: { status: 'resolved' }, message: 'Incident resolved.' })}>
              <CheckCheck className="size-4" /> Resolve
            </Button>
          ) : (
            <Button variant="secondary" loading={update.isPending} onClick={() => update.mutate({ patch: { status: 'open' }, message: 'Incident reopened.' })}>
              <RotateCcw className="size-4" /> Reopen
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-6">
        <p className="text-base leading-relaxed text-ink">{i.description}</p>

        <AiSuggestion incident={i} teams={teamMap} onAccept={accept} onEdit={editFromSuggestion} accepting={update.isPending} />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-muted uppercase">
              <Camera className="size-3.5" /> Photo
            </p>
            {i.photo_url ? (
              // Signed URL from the api, any host: a plain img is simplest here.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={i.photo_url} alt="Photo attached to the report" className="aspect-[4/3] w-full rounded-2xl object-cover ring-1 ring-line" />
            ) : (
              <div className="grid aspect-[4/3] place-items-center rounded-2xl border-[1.5px] border-dashed border-line/60 text-sm text-dim">No photo</div>
            )}
          </div>
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-muted uppercase">
              <MapPin className="size-3.5" /> Location
            </p>
            {hasLocation ? (
              <VenueCanvas
                zones={zones}
                pois={pois.filter((p) => p.kind === 'stage' || p.kind === 'post')}
                poiStyle={() => ({ size: 14, dim: true })}
                zoneStyle={() => ({ opacity: 0.08, label: null })}
                marker={{ x: i.x!, y: i.y! }}
              />
            ) : (
              <div className="grid aspect-[16/10] place-items-center rounded-2xl border-[1.5px] border-dashed border-line/60 text-sm text-dim">No location</div>
            )}
          </div>
        </div>

        <div ref={editRef} className="space-y-4 rounded-2xl border-[1.5px] border-line/50 bg-night/40 p-4">
          <p className="tri font-display text-xl">Triage by hand</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Severity">
              <Select value={manual.severity} onChange={(e) => setManual({ ...manual, severity: e.target.value as Manual['severity'] })}>
                <option value="">Not set</option>
                {INCIDENT_SEVERITIES.map((v) => (
                  <option key={v} value={v}>
                    {titleCase(v)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Category">
              <Select value={manual.category} onChange={(e) => setManual({ ...manual, category: e.target.value as IncidentCategory })}>
                {INCIDENT_CATEGORIES.map((v) => (
                  <option key={v} value={v}>
                    {titleCase(v)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Team">
              <Select value={manual.team} onChange={(e) => setManual({ ...manual, team: e.target.value })}>
                <option value="">Unassigned</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" disabled={!dirty} onClick={() => setManual(manualFrom(i))}>
              Reset
            </Button>
            <Button
              size="sm"
              variant="primary"
              disabled={!dirty}
              loading={update.isPending}
              onClick={() =>
                update.mutate({
                  patch: { severity: manual.severity || null, category: manual.category, assigned_team_id: manual.team || null },
                  message: 'Triage saved.',
                })
              }
            >
              Save
            </Button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
