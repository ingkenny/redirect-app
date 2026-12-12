import type { ShiftRecap } from '@redirect/shared';
import { router } from 'expo-router';
import { useState } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { StoryPlayer, type StorySlide } from '@/components/stories/StoryPlayer';
import { ErrorView } from '@/features/crew/components/ErrorView';
import { LoadingView } from '@/features/crew/components/LoadingView';
import { RecapSlide } from '@/features/crew/components/RecapSlide';
import { useShiftRecap } from '@/features/crew/hooks/useShiftRecap';
import { useSession } from '@/lib/session';

function buildSlides(recap: ShiftRecap, festival: string): StorySlide[] {
  const slides: StorySlide[] = [
    { key: 'intro', render: () => <RecapSlide overline={festival} big="Your shift, wrapped" caption="Tap to continue." variant="sunset" /> },
    { key: 'hours', render: () => <RecapSlide overline="You worked" big={`${recap.hours_worked}h`} caption="on site, keeping the festival running." /> },
    { key: 'tasks', render: () => <RecapSlide overline="Tasks closed" big={String(recap.tasks_closed)} caption="things done so others could dance." /> },
    {
      key: 'incidents',
      render: () => (
        <RecapSlide
          overline="Incidents reported"
          big={String(recap.incidents_reported)}
          caption={recap.incidents_reported ? 'Every report helped someone faster.' : 'A calm shift. Nice.'}
        />
      ),
    },
  ];
  if (recap.zone_cleaned) {
    slides.push({ key: 'zone', render: () => <RecapSlide overline="You cleaned" big={recap.zone_cleaned!} caption="and left it better than you found it." /> });
  }
  slides.push({
    key: 'thanks',
    durationMs: 8000,
    render: () => <RecapSlide overline="Thank you" big="❤️" caption={recap.thank_you_note} variant="sunset" />,
  });
  return slides;
}

export default function RecapScreen() {
  const { event } = useSession();
  const recap = useShiftRecap();
  const [closed, setClosed] = useState(false);

  if (recap.isPending) return <LoadingView label="Wrapping up your shift…" />;
  if (recap.isError) return <ErrorView error={recap.error} onRetry={() => void recap.refetch()} title="Could not load your recap" />;

  if (closed) {
    return (
      <EmptyState
        emoji="🎉"
        title="That's a wrap"
        message={recap.data.thank_you_note}
        actionLabel="Watch again"
        onAction={() => setClosed(false)}
      />
    );
  }

  return (
    <StoryPlayer
      slides={buildSlides(recap.data, event?.name ?? 'Festival')}
      onClose={() => (router.canGoBack() ? router.back() : setClosed(true))}
    />
  );
}
