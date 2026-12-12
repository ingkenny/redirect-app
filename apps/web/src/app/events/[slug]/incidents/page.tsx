'use client';
import { Suspense } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Siren } from 'lucide-react';
import { byId, useIncidents, useMembers, useTeams } from '@/lib/queries';
import { Card, CardHeader } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/PageHeader';
import { QueryState } from '@/components/ui/States';
import { IncidentDrawer } from '@/components/incidents/IncidentDrawer';
import { IncidentTable } from '@/components/incidents/IncidentTable';

function IncidentsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const selectedId = params.get('id');
  const incidentsQ = useIncidents();
  const teamsQ = useTeams();
  const people = new Map((useMembers().data ?? []).map((m) => [m.profile.id, m.profile.display_name]));
  const teams = byId(teamsQ.data);

  // The open incident lives in the URL (?id=...), so Live ops can link straight to it.
  const select = (id: string | null) => router.replace(id ? `${pathname}?id=${id}` : pathname, { scroll: false });
  const selected = incidentsQ.data?.find((i) => i.id === selectedId) ?? null;

  return (
    <>
      <Card>
        <CardHeader title="Reports" subtitle="Critical first, then newest · click a row for details and AI triage" icon={<Siren className="size-4" />} />
        <QueryState query={incidentsQ} loadingLabel="Loading incidents…">
          {(incidents) => <IncidentTable incidents={incidents} teams={teams} people={people} selectedId={selectedId} onSelect={select} />}
        </QueryState>
      </Card>
      <IncidentDrawer
        incident={selected}
        teams={teamsQ.data ?? []}
        reporter={selected ? (people.get(selected.reporter_id) ?? 'a crew member') : ''}
        onClose={() => select(null)}
      />
    </>
  );
}

export default function IncidentsPage() {
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Triage" title="Incidents" subtitle="Reports from the crew, triaged by AI in seconds. Accept in one click or set it by hand." />
      <Suspense>
        <IncidentsContent />
      </Suspense>
    </div>
  );
}
