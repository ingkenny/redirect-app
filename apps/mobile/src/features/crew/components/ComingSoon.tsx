// Placeholder for crew screens that are not built yet.
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

type Props = { title: string; message?: string; emoji?: string };

export function ComingSoon({ title, message = 'This screen is coming soon.', emoji = '🚧' }: Props) {
  return (
    <Screen edges={[]}>
      <EmptyState title={title} message={message} emoji={emoji} />
    </Screen>
  );
}
