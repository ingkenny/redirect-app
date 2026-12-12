import { useSession } from '../../../lib/session';

/** Current event id, or '' while the session loads (queries use `enabled: !!eventId`). */
export function useFanEventId(): string {
  return useSession().eventId ?? '';
}
