import type { IncidentInput, UploadFile } from '@redirect/shared';
import { useMutation } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession } from '@/lib/session';

type Vars = { input: IncidentInput; photo: UploadFile | null };

/** Sends an incident report; the AI triage fills in severity and team on the server. */
export function useReportIncident() {
  const { eventId } = useSession();
  return useMutation({
    mutationFn: ({ input, photo }: Vars) => {
      if (!eventId) throw new Error('You are not part of an event');
      return api.incidents.reportIncident(eventId, input, photo);
    },
  });
}
