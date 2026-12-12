import type { QueueLevel } from '@redirect/shared';
import { Badge } from '../../../components/Badge';
import type { Tone } from '../../../theme';

const TONE: Record<QueueLevel, Tone> = { low: 'success', medium: 'warning', high: 'critical' };
const LABEL: Record<QueueLevel, string> = { low: 'Walk in', medium: 'Busy', high: 'Long queue' };

/** Compact live queue status. */
export function QueueBadge({ level }: { level: QueueLevel }) {
  return <Badge label={LABEL[level]} tone={TONE[level]} dot />;
}
