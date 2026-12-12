import { EmptyState } from '@/components/EmptyState';
import { getErrorMessage } from '@/lib/errors';

type Props = { error: unknown; onRetry: () => void; title?: string };

export function ErrorView({ error, onRetry, title = 'Something went wrong' }: Props) {
  return <EmptyState emoji="⚠️" title={title} message={getErrorMessage(error)} actionLabel="Try again" onAction={onRetry} />;
}
