'use client';
import { usePois, useZones } from '@/lib/queries';
import { PageHeader } from '@/components/ui/PageHeader';
import { ErrorState, Loading } from '@/components/ui/States';
import { MapEditor } from '@/components/map/MapEditor';

export default function MapPage() {
  const poisQ = usePois();
  const zonesQ = useZones();
  const error = poisQ.error ?? zonesQ.error;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Venue"
        title="Map editor"
        subtitle="Place stages, food, water, exits and crew posts, and draw the zones. Crew and fans see changes on their phones."
      />
      {poisQ.isLoading || zonesQ.isLoading ? (
        <Loading label="Loading the map…" />
      ) : error ? (
        <ErrorState
          error={error}
          onRetry={() => {
            void poisQ.refetch();
            void zonesQ.refetch();
          }}
        />
      ) : (
        <MapEditor pois={poisQ.data ?? []} zones={zonesQ.data ?? []} />
      )}
    </div>
  );
}
