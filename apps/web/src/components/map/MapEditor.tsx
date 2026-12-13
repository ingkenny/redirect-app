'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { MapPin, MousePointer2, Pentagon, Search, Undo2, X } from 'lucide-react';
import { isPointInPolygon, type Point, type Poi, type PoiInput, type PoiKind, type Zone, type ZoneInput } from '@redirect/shared';
import { api } from '@/lib/api';
import { useEvent } from '@/lib/event-context';
import { errorMessage, POI_META, ZONE_KIND_LABEL } from '@/lib/format';
import { keys } from '@/lib/keys';
import { Badge, Dot } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Dialog } from '@/components/ui/Dialog';
import { Input, Toggle } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState } from '@/components/ui/States';
import { MAP_H, MAP_W, VenueCanvas } from './VenueCanvas';
import { PoiForm } from './PoiForm';
import { ZoneDrawer } from './ZoneDrawer';
import { ZoneResizer } from './ZoneResizer';

type Mode = 'select' | 'poi' | 'zone';
/** What the side panel edits. `id` null = something new, not saved yet. */
type Editing = { type: 'poi'; id: string | null; at: Point } | { type: 'zone'; id: string | null; polygon: Point[] } | null;
type Confirm = { type: 'poi' | 'zone'; id: string; name: string } | null;

/** Clicking this close (in map pixels) to the first corner closes the polygon. */
const CLOSE_RADIUS = 22;

function zoneAt(point: Point, zones: Zone[]): string | null {
  return zones.find((z) => isPointInPolygon(point, z.polygon))?.id ?? null;
}

function upsertIn<T extends { id: string }>(list: T[] | undefined, item: T): T[] {
  if (!list) return [item];
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
}

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

export function MapEditor({ pois, zones }: { pois: Poi[]; zones: Zone[] }) {
  const { event } = useEvent();
  const qc = useQueryClient();
  const [mode, setMode] = useState<Mode>('select');
  const [editing, setEditing] = useState<Editing>(null);
  const [drawing, setDrawing] = useState<Point[]>([]);
  /** Set while redrawing the shape of an existing zone. */
  const [redrawId, setRedrawId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [labels, setLabels] = useState(true);
  const [tab, setTab] = useState<'points' | 'zones'>('points');
  const [kindFilter, setKindFilter] = useState<Set<PoiKind>>(new Set());
  const [search, setSearch] = useState('');

  const refresh = (what: 'pois' | 'zones') => {
    qc.invalidateQueries({ queryKey: what === 'pois' ? keys.pois(event.id) : keys.zones(event.id) });
    qc.invalidateQueries({ queryKey: keys.overview(event.id) });
    qc.invalidateQueries({ queryKey: keys.exits(event.id) });
    if (what === 'zones') {
      qc.invalidateQueries({ queryKey: keys.pois(event.id) });
      qc.invalidateQueries({ queryKey: keys.zoneCrowd(event.id) });
    }
  };

  const savePoi = useMutation({
    mutationFn: (input: PoiInput) => api.map.upsertPoi(input),
    onSuccess: (poi, input) => {
      qc.setQueryData<Poi[]>(keys.pois(event.id), (list) => upsertIn(list, poi));
      refresh('pois');
      toast.success(input.id ? `Saved “${poi.name}”` : `Added “${poi.name}” to the map`);
      setEditing(null);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  // Dragging a pin: move it at once, save in the background, roll back on error.
  const movePoi = useMutation({
    mutationFn: ({ poi, at }: { poi: Poi; at: Point }) =>
      api.map.upsertPoi({ id: poi.id, event_id: poi.event_id, name: poi.name, kind: poi.kind, description: poi.description, x: at.x, y: at.y, zone_id: poi.zone_id, is_public: poi.is_public }),
    onMutate: ({ poi, at }) => {
      qc.setQueryData<Poi[]>(keys.pois(event.id), (list) => list?.map((p) => (p.id === poi.id ? { ...p, x: at.x, y: at.y } : p)));
    },
    onSuccess: (poi) => {
      qc.setQueryData<Poi[]>(keys.pois(event.id), (list) => upsertIn(list, poi));
      toast.success(`Moved “${poi.name}”`);
    },
    onError: (e) => {
      toast.error(errorMessage(e));
      refresh('pois');
    },
  });

  const removePoi = useMutation({
    mutationFn: (id: string) => api.map.deletePoi(id),
    onSuccess: (_, id) => {
      qc.setQueryData<Poi[]>(keys.pois(event.id), (list) => list?.filter((p) => p.id !== id));
      refresh('pois');
      toast.success('Point deleted');
      setEditing(null);
      setConfirm(null);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const saveZone = useMutation({
    mutationFn: (input: ZoneInput) => api.map.upsertZone(input),
    onSuccess: (zone, input) => {
      qc.setQueryData<Zone[]>(keys.zones(event.id), (list) => upsertIn(list, zone));
      refresh('zones');
      toast.success(input.id ? `Saved “${zone.name}”` : `Created zone “${zone.name}”`);
      setEditing(null);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const removeZone = useMutation({
    mutationFn: (id: string) => api.map.deleteZone(id),
    onSuccess: (_, id) => {
      qc.setQueryData<Zone[]>(keys.zones(event.id), (list) => list?.filter((z) => z.id !== id));
      refresh('zones');
      toast.success('Zone deleted. Its points stay on the map.');
      setEditing(null);
      setConfirm(null);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  function switchMode(next: Mode) {
    setMode(next);
    setDrawing([]);
    setRedrawId(null);
    if (next !== 'select') setEditing(null);
  }

  function finishDrawing(points = drawing) {
    if (points.length < 3) {
      toast.error('A zone needs at least 3 corners');
      return;
    }
    setEditing({ type: 'zone', id: redrawId, polygon: points });
    setDrawing([]);
    setRedrawId(null);
    setMode('select');
  }

  function cancelDrawing() {
    const wasRedraw = redrawId;
    setDrawing([]);
    setRedrawId(null);
    setMode('select');
    // Back to the zone that was being reshaped, with its old polygon.
    const z = wasRedraw ? zones.find((x) => x.id === wasRedraw) : null;
    if (z) setEditing({ type: 'zone', id: z.id, polygon: z.polygon });
  }

  function onMapClick(p: Point) {
    if (mode === 'poi') {
      setEditing((e) => (e?.type === 'poi' && e.id === null ? { ...e, at: p } : { type: 'poi', id: null, at: p }));
    } else if (mode === 'zone') {
      const first = drawing[0];
      if (first && drawing.length >= 3 && Math.hypot((p.x - first.x) * MAP_W, (p.y - first.y) * MAP_H) < CLOSE_RADIUS) finishDrawing();
      else setDrawing((d) => [...d, p]);
    } else {
      setEditing(null);
    }
  }

  function selectPoi(poi: Poi) {
    switchMode('select');
    setEditing({ type: 'poi', id: poi.id, at: { x: poi.x, y: poi.y } });
  }

  function selectZone(zone: Zone) {
    switchMode('select');
    setEditing({ type: 'zone', id: zone.id, polygon: zone.polygon });
  }

  function onPoiMove(poi: Poi, at: Point) {
    movePoi.mutate({ poi, at });
    setEditing((e) => (e?.type === 'poi' && e.id === poi.id ? { ...e, at } : e));
  }

  // Keyboard: Enter finishes a zone, Backspace removes the last corner, Esc cancels / closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirm || isTyping(e.target)) return;
      if (mode === 'zone') {
        if (e.key === 'Enter') finishDrawing();
        else if (e.key === 'Backspace' || (e.key === 'z' && (e.ctrlKey || e.metaKey))) {
          e.preventDefault();
          setDrawing((d) => d.slice(0, -1));
        } else if (e.key === 'Escape') cancelDrawing();
      } else if (e.key === 'Escape') {
        setEditing(null);
        if (mode === 'poi') setMode('select');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const editingPoi = editing?.type === 'poi' && editing.id ? (pois.find((p) => p.id === editing.id) ?? null) : null;
  const editingZone = editing?.type === 'zone' && editing.id ? (zones.find((z) => z.id === editing.id) ?? null) : null;
  const newPoiAt = editing?.type === 'poi' && editing.id === null ? editing.at : null;

  // Show a reshaped zone with its new polygon while it is not saved yet.
  const shownZones = useMemo(
    () => (editing?.type === 'zone' && editing.id ? zones.map((z) => (z.id === editing.id ? { ...z, polygon: editing.polygon } : z)) : zones),
    [zones, editing],
  );
  const draft = mode === 'zone' ? drawing : editing?.type === 'zone' && editing.id === null ? editing.polygon : undefined;

  const poiCountByZone = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of pois) if (p.zone_id) m.set(p.zone_id, (m.get(p.zone_id) ?? 0) + 1);
    return m;
  }, [pois]);

  const q = search.trim().toLowerCase();
  const kindsPresent = useMemo(() => [...new Set(pois.map((p) => p.kind))].sort((a, b) => POI_META[a].label.localeCompare(POI_META[b].label)), [pois]);
  const filteredPois = pois
    .filter((p) => (kindFilter.size === 0 || kindFilter.has(p.kind)) && (!q || p.name.toLowerCase().includes(q)))
    .sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name));
  const filteredZones = zones.filter((z) => !q || z.name.toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));

  const toggleKind = (k: PoiKind) =>
    setKindFilter((s) => {
      const next = new Set(s);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
      {/* ---------- Map + toolbar ---------- */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <ModeButton active={mode === 'select'} onClick={() => switchMode('select')} icon={<MousePointer2 className="size-4" />} label="Select" />
          <ModeButton active={mode === 'poi'} onClick={() => switchMode('poi')} icon={<MapPin className="size-4" />} label="Add point" />
          <ModeButton active={mode === 'zone'} onClick={() => switchMode('zone')} icon={<Pentagon className="size-4" />} label="Draw zone" />
          <div className="ml-auto">
            <Toggle checked={labels} onChange={setLabels} label="Labels" />
          </div>
        </div>

        <HintBar>
          {mode === 'select' && (
            <>
              Click a pin or a zone to edit it. <b className="text-ink">Drag a pin</b> to move it.
              {editing?.type === 'zone' && (
                <>
                  {' '}
                  <b className="text-ink">Drag the handles</b> to resize the zone (corners keep the shape, Shift stretches), then Save.
                </>
              )}
            </>
          )}
          {mode === 'poi' && (
            <>
              <b className="text-ink">Click anywhere on the map</b> to drop a new point. Esc to stop.
            </>
          )}
          {mode === 'zone' && (
            <div className="flex w-full flex-wrap items-center gap-2">
              <span>
                {redrawId ? 'Redrawing the zone. ' : ''}
                <b className="text-ink">Click to add corners</b>, then click the first corner or press Enter.
              </span>
              <Badge tone="accent">{drawing.length} corners</Badge>
              <span className="ml-auto flex gap-1.5">
                <Button size="sm" variant="ghost" disabled={!drawing.length} onClick={() => setDrawing((d) => d.slice(0, -1))}>
                  <Undo2 className="size-3.5" /> Undo
                </Button>
                <Button size="sm" variant="ghost" onClick={cancelDrawing}>
                  <X className="size-3.5" /> Cancel
                </Button>
                <Button size="sm" variant="accent" disabled={drawing.length < 3} onClick={() => finishDrawing()}>
                  Finish zone
                </Button>
              </span>
            </div>
          )}
        </HintBar>

        <VenueCanvas
          pois={pois}
          zones={shownZones}
          showLabels={labels}
          cursor={mode === 'select' ? undefined : 'crosshair'}
          selectedPoiId={editing?.type === 'poi' ? editing.id : null}
          selectedZoneId={editing?.type === 'zone' ? editing.id : null}
          draft={draft}
          zoneStyle={(z) => ({
            opacity: z.id === redrawId ? 0.05 : 0.2,
            dashed: z.id === redrawId,
            label: labels ? z.name : null,
          })}
          poiStyle={(p) => ({
            dim: (kindFilter.size > 0 && !kindFilter.has(p.kind)) || mode === 'zone',
            label: labels ? p.name : null,
            labelSize: 15,
          })}
          onMapClick={onMapClick}
          onPoiClick={mode === 'zone' ? undefined : selectPoi}
          onZoneClick={mode === 'select' ? selectZone : undefined}
          onPoiMove={mode === 'select' ? onPoiMove : undefined}
        >
          {mode === 'select' && editing?.type === 'zone' && (
            <ZoneResizer polygon={editing.polygon} onChange={(polygon) => setEditing((e) => (e?.type === 'zone' ? { ...e, polygon } : e))} />
          )}
          {newPoiAt && (
            <g transform={`translate(${newPoiAt.x * MAP_W} ${newPoiAt.y * MAP_H})`} pointerEvents="none">
              <circle r={30} fill="#FF2BD6" className="pulse-ring" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
              <circle r={17} fill="#FF2BD6" stroke="#FFFFFF" strokeWidth={5} />
              <text textAnchor="middle" dominantBaseline="central" fontSize={22} fontWeight={800} fill="#FFFFFF">
                +
              </text>
            </g>
          )}
        </VenueCanvas>

        <Legend />
      </div>

      {/* ---------- Side panel: form or list ---------- */}
      <div className="xl:sticky xl:top-6">
        {editing?.type === 'poi' ? (
          <Card>
            <CardHeader
              title={editingPoi ? 'Edit point' : 'New point'}
              subtitle={editingPoi ? POI_META[editingPoi.kind].label : 'Fill in the details, then add it.'}
              action={<CloseButton onClick={() => setEditing(null)} />}
            />
            <div className="px-6 pb-6">
              <PoiForm
                eventId={event.id}
                poi={editingPoi}
                at={editing.at}
                zones={zones}
                suggestedZoneId={zoneAt(editing.at, zones)}
                saving={savePoi.isPending}
                onSave={(input) => savePoi.mutate(input)}
                onDelete={editingPoi ? () => setConfirm({ type: 'poi', id: editingPoi.id, name: editingPoi.name }) : undefined}
                onCancel={() => setEditing(null)}
              />
            </div>
          </Card>
        ) : editing?.type === 'zone' ? (
          <Card>
            <CardHeader
              title={editingZone ? 'Edit zone' : 'New zone'}
              subtitle={editingZone ? ZONE_KIND_LABEL[editingZone.kind] : 'Name it and pick a color.'}
              action={<CloseButton onClick={() => setEditing(null)} />}
            />
            <div className="px-6 pb-6">
              <ZoneDrawer
                eventId={event.id}
                zone={editingZone}
                polygon={editing.polygon}
                usedColors={zones.map((z) => z.color)}
                poiCount={editingZone ? (poiCountByZone.get(editingZone.id) ?? 0) : 0}
                saving={saveZone.isPending}
                onSave={(input) => saveZone.mutate(input)}
                onRedraw={
                  editingZone
                    ? () => {
                        setEditing(null);
                        setMode('zone');
                        setDrawing([]);
                        setRedrawId(editingZone.id);
                      }
                    : undefined
                }
                onDelete={editingZone ? () => setConfirm({ type: 'zone', id: editingZone.id, name: editingZone.name }) : undefined}
                onCancel={() => setEditing(null)}
              />
            </div>
          </Card>
        ) : (
          <Card>
            <CardHeader
              title="On the map"
              subtitle={`${pois.length} points · ${zones.length} zones`}
              action={
                <Segmented
                  size="sm"
                  value={tab}
                  onChange={setTab}
                  options={[
                    { value: 'points', label: 'Points' },
                    { value: 'zones', label: 'Zones' },
                  ]}
                />
              }
            />
            <div className="space-y-3 px-6 pb-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" aria-hidden />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={tab === 'points' ? 'Search points' : 'Search zones'} className="pl-9" />
              </div>
              {tab === 'points' && kindsPresent.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  {kindsPresent.map((k) => (
                    <Chip key={k} selected={kindFilter.has(k)} onClick={() => toggleKind(k)} color={POI_META[k].color}>
                      {POI_META[k].label}
                    </Chip>
                  ))}
                </div>
              )}
            </div>
            <ul className="max-h-[560px] overflow-y-auto px-3 pb-4">
              {tab === 'points' &&
                (filteredPois.length ? (
                  filteredPois.map((p) => (
                    <li key={p.id}>
                      <button
                        type="button"
                        onClick={() => selectPoi(p)}
                        className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-raised/70"
                      >
                        <span
                          className="flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-night"
                          style={{ background: POI_META[p.kind].color }}
                          aria-hidden
                        >
                          {POI_META[p.kind].glyph}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{p.name}</span>
                          <span className="block truncate text-xs text-dim">
                            {POI_META[p.kind].label}
                            {p.zone_id && zones.find((z) => z.id === p.zone_id) ? ` · ${zones.find((z) => z.id === p.zone_id)!.name}` : ''}
                          </span>
                        </span>
                        {!p.is_public && <Badge>Crew</Badge>}
                      </button>
                    </li>
                  ))
                ) : (
                  <EmptyState title={pois.length ? 'No points match' : 'No points yet'} icon={<MapPin className="size-7" />}>
                    {pois.length ? 'Clear the search or the filters.' : 'Pick “Add point” and click on the map.'}
                  </EmptyState>
                ))}
              {tab === 'zones' &&
                (filteredZones.length ? (
                  filteredZones.map((z) => (
                    <li key={z.id}>
                      <button
                        type="button"
                        onClick={() => selectZone(z)}
                        className="flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-raised/70"
                      >
                        <Dot color={z.color} className="size-3.5" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{z.name}</span>
                          <span className="block truncate text-xs text-dim">
                            {ZONE_KIND_LABEL[z.kind]} · {poiCountByZone.get(z.id) ?? 0} points · weight {z.area_weight}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))
                ) : (
                  <EmptyState title={zones.length ? 'No zones match' : 'No zones yet'} icon={<Pentagon className="size-7" />}>
                    {zones.length ? 'Clear the search.' : 'Pick “Draw zone” and click the corners on the map.'}
                  </EmptyState>
                ))}
            </ul>
          </Card>
        )}
      </div>

      <Dialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.type === 'zone' ? 'Delete zone?' : 'Delete point?'}
        description={
          confirm?.type === 'zone'
            ? `“${confirm.name}” disappears from every map. The points inside it stay, without a zone.`
            : `“${confirm?.name ?? ''}” disappears from the crew and fan maps.`
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Keep it
            </Button>
            <Button
              variant="danger"
              loading={removePoi.isPending || removeZone.isPending}
              onClick={() => confirm && (confirm.type === 'zone' ? removeZone.mutate(confirm.id) : removePoi.mutate(confirm.id))}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">This can’t be undone.</p>
      </Dialog>
    </div>
  );
}

function ModeButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: ReactNode; label: string }) {
  return (
    <Button variant={active ? 'primary' : 'secondary'} aria-pressed={active} onClick={onClick}>
      {icon} {label}
    </Button>
  );
}

function HintBar({ children }: { children: ReactNode }) {
  return <div className="flex min-h-11 items-center rounded-2xl border border-line/60 bg-night/60 px-4 py-2 text-sm text-muted"><div className="w-full">{children}</div></div>;
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label="Close" className="rounded-md p-1 text-dim hover:bg-raised hover:text-ink">
      <X className="size-5" />
    </button>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-dim">
      {(Object.keys(POI_META) as PoiKind[]).map((k) => (
        <span key={k} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: POI_META[k].color }} aria-hidden />
          {POI_META[k].label}
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-full border border-dashed border-ink" aria-hidden /> dashed = crew only
      </span>
    </div>
  );
}
