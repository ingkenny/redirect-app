'use client';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Hammer, ListChecks, Map as MapIcon, Plus, Trash2 } from 'lucide-react';
import type { CleanupKind, CleanupZone, CleanupZoneProgress } from '@redirect/shared';
import { api } from '@/lib/api';
import { useCrud } from '@/lib/crud';
import { useEvent } from '@/lib/event-context';
import { errorMessage } from '@/lib/format';
import { keys } from '@/lib/keys';
import { useCleanupProgress, useMembers, useZones } from '@/lib/queries';
import { Card, CardHeader } from '@/components/ui/Card';
import { BigStat } from '@/components/ui/BigStat';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, QueryState } from '@/components/ui/States';
import { CleanupAssignDialog } from '@/components/cleanup/CleanupAssignDialog';
import { CleanupProgressMap } from '@/components/cleanup/CleanupProgressMap';
import { CleanupZoneDetail } from '@/components/cleanup/CleanupZoneDetail';
import { CleanupZoneDialog } from '@/components/cleanup/CleanupZoneDialog';
import { CleanupZoneTable } from '@/components/cleanup/CleanupZoneTable';
import { suggestVolunteers, WORK_COPY } from '@/components/cleanup/cleanupMeta';

/** Setup (before the festival) and Cleanup (after) share this page: zones, volunteers, checklists, photos, verify. */
export function WorkZonesPage({ kind }: { kind: CleanupKind }) {
  const copy = WORK_COPY[kind];
  const { event } = useEvent();
  const qc = useQueryClient();
  const progressQ = useCleanupProgress(kind);
  const zones = useZones().data ?? [];
  const members = useMembers().data ?? [];
  const memberById = new Map(members.map((m) => [m.profile.id, m]));
  const rows = progressQ.data?.zones ?? [];

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ editing: CleanupZone | null } | null>(null);
  const [assignId, setAssignId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<CleanupZoneProgress | null>(null);
  // Always read the assign row from fresh data, so ticks show up right away.
  const assignRow = rows.find((r) => r.cleanup_zone.id === assignId) ?? null;
  const selected = rows.find((r) => r.cleanup_zone.id === selectedId) ?? null;

  const zoneName = (zoneId: string) => zones.find((z) => z.id === zoneId)?.name ?? 'Zone';
  const zonesCrud = useCrud(api.admin.cleanupZones, keys.cleanupZones(event.id, kind), {
    saved: (cz, input) => (input.id ? `${zoneName(cz.zone_id)} saved` : `${zoneName(cz.zone_id)} added to the ${copy.noun}`),
    removed: `Zone removed from the ${copy.noun}`,
    alsoRefresh: [keys.cleanup(event.id, kind)],
    onSaved: (cz) => {
      setDialog(null);
      setSelectedId(cz.id);
    },
    onRemoved: () => {
      setRemoving(null);
      setSelectedId(null);
    },
  });
  const assignCrud = useCrud(api.admin.cleanupAssignments, keys.cleanup(event.id, kind), {
    saved: (a) => `${memberById.get(a.user_id)?.profile.display_name ?? 'Crew member'} assigned`,
    removed: 'Assignment removed',
    alsoRefresh: [keys.cleanupZones(event.id, kind)],
  });
  const busyUserId = assignCrud.save.isPending
    ? (assignCrud.save.variables?.user_id ?? null)
    : assignCrud.remove.isPending
      ? (assignRow?.assignments.find((a) => a.id === assignCrud.remove.variables)?.user_id ?? null)
      : null;

  const verify = useMutation({
    mutationFn: (cleanupZoneId: string) => api.cleanup.verifyCleanupZone(cleanupZoneId),
    onSuccess: (cz) => {
      qc.invalidateQueries({ queryKey: keys.cleanup(event.id, kind) });
      qc.invalidateQueries({ queryKey: keys.cleanupZones(event.id, kind) });
      toast.success(`${zoneName(cz.zone_id)} verified`);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const cleaningZones = rows.map((r) => r.zone);
  const suggest = (zoneId: string) => {
    const zone = zones.find((z) => z.id === zoneId);
    const set = cleaningZones.some((z) => z.id === zoneId) ? cleaningZones : [...cleaningZones, zone];
    return suggestVolunteers(zone, set, members);
  };

  const finished = rows.filter((r) => r.cleanup_zone.status === 'done' || r.cleanup_zone.status === 'verified').length;
  const assigned = rows.reduce((s, r) => s + r.assignments.length, 0);
  const required = rows.reduce((s, r) => s + r.cleanup_zone.required_volunteers, 0);
  const percent = progressQ.data?.percent_done ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={copy.eyebrow}
        title={copy.title}
        subtitle={copy.subtitle}
        actions={
          <div className="flex gap-6 text-right">
            <BigStat value={`${percent}%`} label={copy.done} color="#39FF14" />
            <BigStat value={`${finished}/${rows.length}`} label="zones done" color="#2EF59A" />
            <BigStat value={`${assigned}/${required}`} label="crew assigned" color={assigned < required ? '#FFC53D' : '#2EF59A'} />
          </div>
        }
      />

      <QueryState query={progressQ} loadingLabel={`Loading ${copy.noun}…`}>
        {(progress) => (
          <div className="grid items-start gap-5 xl:grid-cols-5">
            <div className="space-y-5 xl:col-span-3">
              <Card>
                <CardHeader
                  title={copy.zonesTitle}
                  subtitle="Click a row to see who is on it"
                  icon={<ListChecks className="size-4" />}
                  action={
                    <Button size="sm" onClick={() => setDialog({ editing: null })} disabled={rows.length >= zones.length && zones.length > 0}>
                      <Plus className="size-3.5" /> Add zone
                    </Button>
                  }
                />
                <div className="pb-3">
                  {rows.length === 0 ? (
                    <div className="px-5 pb-3">
                      <EmptyState title={copy.empty} icon={kind === 'setup' ? <Hammer className="size-7" /> : <Trash2 className="size-7" />}>
                        {copy.emptyHint}
                      </EmptyState>
                    </div>
                  ) : (
                    <CleanupZoneTable
                      noun={copy.noun}
                      rows={rows}
                      selectedId={selectedId}
                      onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
                      onEdit={(r) => setDialog({ editing: r.cleanup_zone })}
                      onAssign={(r) => setAssignId(r.cleanup_zone.id)}
                      onRemove={(r) => setRemoving(r)}
                    />
                  )}
                </div>
              </Card>

              {selected && (
                <Card>
                  <div className="p-5">
                    <CleanupZoneDetail
                      row={selected}
                      members={memberById}
                      verifying={verify.isPending}
                      onVerify={() => verify.mutate(selected.cleanup_zone.id)}
                      onAssign={() => setAssignId(selected.cleanup_zone.id)}
                    />
                  </div>
                </Card>
              )}
            </div>

            <Card className="xl:sticky xl:top-6 xl:col-span-2">
              <CardHeader
                title="Progress"
                subtitle="Click a zone for details"
                icon={<MapIcon className="size-4" />}
                action={<span className="font-display text-4xl leading-none text-neon neon-text tabular-nums">{percent}%</span>}
              />
              <div className="space-y-4 px-5 pb-5">
                <div className="h-3 overflow-hidden rounded-full bg-raised/80 ring-1 ring-line/50">
                  <div className="h-full rounded-full bg-neon transition-all duration-700" style={{ width: `${percent}%`, boxShadow: '0 0 12px #39FF14' }} />
                </div>
                <CleanupProgressMap noun={copy.noun} progress={progress} zones={zones} selectedId={selectedId} onSelect={setSelectedId} />
              </div>
            </Card>
          </div>
        )}
      </QueryState>

      <CleanupZoneDialog
        kind={kind}
        open={!!dialog}
        eventId={event.id}
        editing={dialog?.editing ?? null}
        zones={zones}
        takenZoneIds={new Set(rows.map((r) => r.zone.id))}
        suggest={suggest}
        saving={zonesCrud.save.isPending}
        onClose={() => setDialog(null)}
        onSave={(input) => zonesCrud.save.mutate(input)}
      />

      <CleanupAssignDialog
        row={assignRow}
        allRows={rows}
        members={members}
        busyUserId={busyUserId}
        onClose={() => setAssignId(null)}
        onAssign={(userId) => assignRow && assignCrud.save.mutate({ cleanup_zone_id: assignRow.cleanup_zone.id, user_id: userId })}
        onUnassign={(a) => assignCrud.remove.mutate(a.id)}
      />

      <ConfirmDialog
        open={!!removing}
        title={`Remove ${removing?.zone.name ?? 'this zone'} from the ${copy.noun}?`}
        description="Its assignments, ticks and photos are deleted too. The zone itself stays on the map."
        confirmLabel="Remove"
        loading={zonesCrud.remove.isPending}
        onConfirm={() => removing && zonesCrud.remove.mutate(removing.cleanup_zone.id)}
        onClose={() => setRemoving(null)}
      />
    </div>
  );
}
