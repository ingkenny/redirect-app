'use client';
import type { Poi, Shift, ShiftAssignment, Team } from '@redirect/shared';
import { clock } from '@/lib/format';

const HOUR = 3_600_000;
const ROW_H = 58;
const LANE_H = 50;

type Row = { id: string | null; name: string; shifts: Shift[] };

/** Overlapping shifts in one row go in separate lanes (greedy, by start time). */
function lanes(shifts: Shift[]): Map<string, number> {
  const ends: number[] = [];
  const out = new Map<string, number>();
  for (const s of [...shifts].sort((a, b) => a.starts_at.localeCompare(b.starts_at))) {
    const start = Date.parse(s.starts_at);
    let lane = ends.findIndex((end) => end <= start);
    if (lane === -1) lane = ends.length;
    ends[lane] = Date.parse(s.ends_at);
    out.set(s.id, lane);
  }
  return out;
}

/**
 * Rows per crew post, bars per shift on a time axis, colored by team.
 * Click a bar to open it; click an empty spot to plan a new shift there.
 */
export function ShiftTimeline({
  shifts,
  posts,
  teams,
  assignments,
  from,
  to,
  now,
  selectedId,
  onSelect,
  onCreateAt,
}: {
  shifts: Shift[];
  posts: Poi[];
  teams: Map<string, Team>;
  assignments: ShiftAssignment[];
  from: number;
  to: number;
  now: number;
  selectedId: string | null;
  onSelect: (shift: Shift) => void;
  onCreateAt: (postId: string | null, at: number) => void;
}) {
  const span = to - from;
  const pct = (t: number) => `${((Math.min(Math.max(t, from), to) - from) / span) * 100}%`;
  const hours: number[] = [];
  for (let t = Math.ceil(from / HOUR) * HOUR; t <= to; t += HOUR) hours.push(t);

  const rows: Row[] = posts.map((p) => ({ id: p.id, name: p.name.replace(/^Post:\s*/, ''), shifts: shifts.filter((s) => s.post_poi_id === p.id) }));
  const loose = shifts.filter((s) => !s.post_poi_id || !posts.some((p) => p.id === s.post_poi_id));
  if (loose.length) rows.push({ id: null, name: 'No post', shifts: loose });

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[900px]">
        {/* Hour axis */}
        <div className="flex border-b border-line/50">
          <div className="w-52 shrink-0" />
          <div className="relative h-8 flex-1">
            {hours.map((h) => (
              <span key={h} className="absolute top-2 -translate-x-1/2 font-mono text-[11px] text-dim" style={{ left: pct(h) }}>
                {clock(new Date(h).toISOString())}
              </span>
            ))}
          </div>
        </div>

        {rows.map((row) => {
          const laneOf = lanes(row.shifts);
          const laneCount = Math.max(1, ...[...laneOf.values()].map((l) => l + 1));
          const height = Math.max(ROW_H, laneCount * LANE_H + 8);
          return (
            <div key={row.id ?? 'none'} className="flex border-b border-line/30">
              <div className="flex w-52 shrink-0 items-center px-4 text-sm font-semibold text-muted" style={{ height }}>
                <span className="truncate">{row.name}</span>
              </div>
              <div
                className="relative flex-1 cursor-copy"
                style={{ height }}
                title="Click an empty spot to plan a shift here"
                onClick={(e) => {
                  const box = e.currentTarget.getBoundingClientRect();
                  const at = from + ((e.clientX - box.left) / box.width) * span;
                  onCreateAt(row.id, Math.floor(at / (HOUR / 2)) * (HOUR / 2));
                }}
              >
                {hours.map((h) => (
                  <span key={h} aria-hidden className="absolute inset-y-0 w-px bg-line/30" style={{ left: pct(h) }} />
                ))}
                {row.shifts.map((s) => {
                  const team = teams.get(s.team_id);
                  const color = team?.color ?? '#A99BD1';
                  const people = assignments.filter((a) => a.shift_id === s.id);
                  const inNow = people.filter((a) => a.checked_in_at && !a.checked_out_at).length;
                  const start = Date.parse(s.starts_at);
                  const end = Date.parse(s.ends_at);
                  const active = start <= now && now < end;
                  const selected = s.id === selectedId;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(s);
                      }}
                      className={`absolute flex cursor-pointer flex-col justify-center overflow-hidden rounded-xl px-2.5 text-left transition hover:brightness-125 ${selected ? 'ring-2 ring-ink' : ''}`}
                      style={{
                        left: pct(start),
                        width: `calc(${pct(end)} - ${pct(start)})`,
                        top: 4 + (laneOf.get(s.id) ?? 0) * LANE_H,
                        height: LANE_H - 6,
                        background: `${color}${active ? '55' : '2e'}`,
                        borderLeft: `4px solid ${color}`,
                        boxShadow: active ? `0 0 16px -4px ${color}` : undefined,
                      }}
                    >
                      <span className="truncate text-xs font-bold text-ink">{s.title}</span>
                      <span className="truncate text-[11px] text-muted">
                        {clock(s.starts_at)}–{clock(s.ends_at)} · {team?.name ?? 'No team'} ·{' '}
                        {people.length ? (active ? `${inNow}/${people.length} in` : `${people.length} people`) : <b className="text-bad">nobody</b>}
                      </span>
                    </button>
                  );
                })}
                {now >= from && now <= to && <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-neon shadow-[0_0_10px] shadow-neon" style={{ left: pct(now) }} />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
