'use client';
import { useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { INCIDENT_SEVERITIES, type Incident, type IncidentSeverity, type Team } from '@redirect/shared';
import { clock, INCIDENT_STATUS_TONE, SEVERITY_TONE, timeAgo, titleCase } from '@/lib/format';
import { Badge, Dot } from '@/components/ui/Badge';
import { Input, Select } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { EmptyState } from '@/components/ui/States';

type StatusFilter = 'active' | 'open' | 'ack' | 'resolved' | 'all';

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'open', label: 'Open' },
  { value: 'ack', label: 'Acknowledged' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'all', label: 'All' },
];

const SEVERITY_RANK: Record<IncidentSeverity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export function effectiveSeverity(i: Incident): IncidentSeverity | null {
  return i.severity ?? i.ai_suggestion?.severity ?? null;
}

export function IncidentTable({
  incidents,
  teams,
  people,
  selectedId,
  onSelect,
}: {
  incidents: Incident[];
  teams: Map<string, Team>;
  people: Map<string, string>;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [status, setStatus] = useState<StatusFilter>('active');
  const [severity, setSeverity] = useState<'' | IncidentSeverity>('');
  const [q, setQ] = useState('');

  const counts = {
    active: incidents.filter((i) => i.status !== 'resolved').length,
    open: incidents.filter((i) => i.status === 'open').length,
    ack: incidents.filter((i) => i.status === 'ack').length,
    resolved: incidents.filter((i) => i.status === 'resolved').length,
    all: incidents.length,
  };

  const needle = q.trim().toLowerCase();
  const rows = incidents
    .filter((i) => (status === 'all' ? true : status === 'active' ? i.status !== 'resolved' : i.status === status))
    .filter((i) => !severity || effectiveSeverity(i) === severity)
    .filter((i) => !needle || i.description.toLowerCase().includes(needle) || i.category.includes(needle))
    // Critical first, then newest.
    .sort((a, b) => {
      const sa = effectiveSeverity(a);
      const sb = effectiveSeverity(b);
      const ra = sa ? SEVERITY_RANK[sa] : 4;
      const rb = sb ? SEVERITY_RANK[sb] : 4;
      if (a.status !== 'resolved' && b.status !== 'resolved' && ra !== rb) return ra - rb;
      return b.created_at.localeCompare(a.created_at);
    });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 px-6 pb-4">
        <Segmented<StatusFilter>
          label="Status"
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS.map((o) => ({ ...o, label: `${o.label} ${counts[o.value]}` }))}
        />
        <div className="w-44">
        <Select aria-label="Severity" value={severity} onChange={(e) => setSeverity(e.target.value as '' | IncidentSeverity)}>
          <option value="">Any severity</option>
          {INCIDENT_SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {titleCase(s)}
            </option>
          ))}
        </Select>
        </div>
        <div className="relative ml-auto w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dim" />
          <Input aria-label="Search" placeholder="Search descriptions" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState title={incidents.length ? 'Nothing matches these filters' : 'No incidents reported'}>
          Crew report incidents from the mobile app; they show up here instantly.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto px-3 pb-3">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] font-bold tracking-wider text-dim uppercase">
                <th className="px-3 py-2">Time • Category</th>
                <th className="px-3 py-2">What happened</th>
                <th className="px-3 py-2">Severity</th>
                <th className="px-3 py-2">Team</th>
                <th className="px-3 py-2">Reported by</th>
                <th className="px-3 py-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((i) => {
                const sev = effectiveSeverity(i);
                const aiOnly = !i.severity && !!i.ai_suggestion;
                const team = teams.get(i.assigned_team_id ?? '');
                const active = i.id === selectedId;
                return (
                  <tr
                    key={i.id}
                    tabIndex={0}
                    onClick={() => onSelect(i.id)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(i.id)}
                    className={`cursor-pointer border-t border-line/40 transition-colors hover:bg-raised/50 focus-visible:bg-raised/60 focus-visible:outline-none ${
                      active ? 'bg-raised/60' : ''
                    } ${sev === 'critical' && i.status !== 'resolved' ? 'shadow-[inset_4px_0_0] shadow-bad' : ''}`}
                  >
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span className="font-display text-lg">
                        <span className="text-neon">{clock(i.created_at)}</span>
                        <span className="mx-2 text-magenta">•</span>
                        <span>{titleCase(i.category)}</span>
                      </span>
                      <span className="block text-xs text-dim">{timeAgo(i.created_at)}</span>
                    </td>
                    <td className="max-w-md px-3 py-3 text-muted">
                      <span className="line-clamp-2">{i.description}</span>
                    </td>
                    <td className="px-3 py-3">
                      {sev ? (
                        <Badge tone={SEVERITY_TONE[sev]}>
                          {aiOnly && <Sparkles className="size-3" aria-label="AI suggestion, not confirmed" />}
                          {sev}
                        </Badge>
                      ) : (
                        <span className="text-dim">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {team ? (
                        <span className="inline-flex items-center gap-2 text-muted">
                          <Dot color={team.color} /> {team.name}
                        </span>
                      ) : (
                        <span className="text-dim">Unassigned</span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-muted">{people.get(i.reporter_id) ?? 'Crew member'}</td>
                    <td className="px-3 py-3 text-right">
                      <Badge tone={INCIDENT_STATUS_TONE[i.status]}>{i.status === 'ack' ? 'Acknowledged' : i.status}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
