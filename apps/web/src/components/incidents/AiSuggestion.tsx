'use client';
import type { ReactNode } from 'react';
import { CheckCircle2, Loader2, Pencil, Sparkles } from 'lucide-react';
import type { Incident, Team } from '@redirect/shared';
import { SEVERITY_TONE, titleCase } from '@/lib/format';
import { Badge, Dot } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

/** True when the incident already has exactly what the AI proposed. */
export function suggestionApplied(i: Incident): boolean {
  const s = i.ai_suggestion;
  return !!s && i.severity === s.severity && i.category === s.category && i.assigned_team_id === s.team_id;
}

/** The AI triage card: proposed severity, category and team, with one-click Accept. */
export function AiSuggestion({
  incident,
  teams,
  onAccept,
  onEdit,
  accepting,
}: {
  incident: Incident;
  teams: Map<string, Team>;
  onAccept: () => void;
  onEdit: () => void;
  accepting: boolean;
}) {
  const s = incident.ai_suggestion;

  if (!s) {
    const recent = Date.now() - new Date(incident.created_at).getTime() < 60_000;
    return (
      <div className="flex items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-violet/60 bg-violet/10 p-4 text-sm text-muted">
        {recent ? <Loader2 className="size-5 animate-spin text-magenta" /> : <Sparkles className="size-5 text-dim" />}
        {recent ? 'AI is triaging this report…' : 'No AI suggestion for this incident. Set it by hand below.'}
      </div>
    );
  }

  const team = s.team_id ? teams.get(s.team_id) : undefined;
  const applied = suggestionApplied(incident);

  return (
    <div className="relative overflow-hidden rounded-2xl border-[1.5px] border-magenta/60 bg-gradient-to-br from-violet/30 via-panel to-magenta/15 p-5 shadow-[0_0_30px_-12px] shadow-magenta">
      <p className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-magenta uppercase">
        <Sparkles className="size-4" /> AI triage
      </p>
      <div className="mt-3 grid grid-cols-3 gap-3">
        <Proposal label="Severity">
          <Badge tone={SEVERITY_TONE[s.severity]} className="text-xs">
            {s.severity}
          </Badge>
        </Proposal>
        <Proposal label="Category">
          <span className="font-display text-xl">{titleCase(s.category)}</span>
        </Proposal>
        <Proposal label="Team">
          {team ? (
            <span className="inline-flex items-center gap-1.5 font-display text-xl">
              <Dot color={team.color} /> {team.name}
            </span>
          ) : (
            <span className="text-sm text-dim">No team</span>
          )}
        </Proposal>
      </div>
      <p className="mt-4 rounded-xl bg-night/50 p-3 text-sm text-muted italic">“{s.reasoning}”</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {applied ? (
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-ok">
            <CheckCircle2 className="size-5" /> Applied
          </span>
        ) : (
          <Button variant="accent" onClick={onAccept} loading={accepting}>
            <CheckCircle2 className="size-4" /> Accept
          </Button>
        )}
        <Button variant="ghost" onClick={onEdit}>
          <Pencil className="size-4" /> Edit
        </Button>
      </div>
    </div>
  );
}

function Proposal({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-bold tracking-wider text-dim uppercase">{label}</p>
      {children}
    </div>
  );
}
