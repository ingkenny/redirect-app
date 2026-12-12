import type { SupabaseClient } from '@supabase/supabase-js';
import type { AiSuggestion, Incident, Unsubscribe, UploadFile } from '../types/domain';
import type { IncidentCategory, IncidentSeverity, IncidentStatus } from '../types/enums';
import { TEAM_IDS, newMockId } from '../mocks/ids';
import { delay, emit, listen, mockStore, nowIso, type MockStore } from '../mocks/store';
import { incidentInputSchema, incidentUpdateSchema, type IncidentInput, type IncidentUpdate } from '../schemas/incident';
import { RedirectApiError, toApiError } from './errors';
import {
  channelName,
  findOrThrow,
  mockFileUrl,
  parseInput,
  requireMockMember,
  requireMockRole,
  requireUserId,
  signedUrls,
  uploadPhoto,
} from './helpers';

export interface IncidentsApi {
  /** Any crew member. The AI triage fills `ai_suggestion` a few seconds later (watch subscribeToIncidents). */
  reportIncident(eventId: string, input: IncidentInput, photo?: UploadFile | null): Promise<Incident>;
  /** Organizers see all; leads their team's and their own; others only what they reported. Newest first. */
  listIncidents(eventId: string, filter?: { status?: IncidentStatus[] }): Promise<Incident[]>;
  /** Leads and organizers (e.g. accept the AI suggestion, acknowledge, resolve). */
  updateIncident(incidentId: string, patch: IncidentUpdate): Promise<Incident>;
  /** New and updated incidents, live. */
  subscribeToIncidents(eventId: string, callback: (incident: Incident) => void): Unsubscribe;
}

/** What the mock "AI" suggests per category; the real one is the triage-incident function. */
const MOCK_TRIAGE: Record<IncidentCategory, { severity: IncidentSeverity; team_id: string; why: string }> = {
  medical: { severity: 'high', team_id: TEAM_IDS.medical, why: 'Possible injury or illness: a medic should check on site.' },
  security: { severity: 'high', team_id: TEAM_IDS.entrance, why: 'Safety risk for people nearby; Entrance has security staff.' },
  crowd: { severity: 'medium', team_id: TEAM_IDS.entrance, why: 'Crowd pressure can escalate quickly; open more lanes.' },
  technical: { severity: 'medium', team_id: TEAM_IDS.stageCrew, why: 'Equipment issue; Stage Crew has the tools.' },
  lost_found: { severity: 'low', team_id: TEAM_IDS.infoWater, why: 'Lost & found is handled at the Info Point.' },
  cleanliness: { severity: 'low', team_id: TEAM_IDS.infoWater, why: 'Low risk, but should be cleared soon.' },
  other: { severity: 'low', team_id: TEAM_IDS.infoWater, why: 'No clear risk from the description; Info can follow up.' },
};

const AI_DELAY_MS = 2500;

const INCIDENT_COLUMNS =
  'id, event_id, reporter_id, category, description, photo_path, x, y, severity, status, assigned_team_id, ai_suggestion, created_at';
const PHOTOS_BUCKET = 'incident-photos';

type IncidentRow = Omit<Incident, 'photo_url'>;

export function realIncidents(client: SupabaseClient): IncidentsApi {
  async function withPhotoUrls(rows: Record<string, unknown>[]): Promise<Incident[]> {
    const urls = await signedUrls(client, PHOTOS_BUCKET, rows.map((r) => (r.photo_path as string | null) ?? null));
    return rows.map((row, i) => ({
      ...(row as unknown as IncidentRow),
      x: row.x === null ? null : Number(row.x),
      y: row.y === null ? null : Number(row.y),
      photo_url: urls[i] ?? null,
    }));
  }

  return {
    async reportIncident(eventId, input, photo) {
      const userId = await requireUserId(client);
      const data = parseInput(incidentInputSchema, input);
      const photo_path = photo ? await uploadPhoto(client, PHOTOS_BUCKET, eventId, photo) : null;
      const { data: row, error } = await client
        .from('incidents')
        .insert({
          event_id: eventId,
          reporter_id: userId,
          category: data.category,
          description: data.description,
          x: data.x ?? null,
          y: data.y ?? null,
          photo_path,
        })
        .select(INCIDENT_COLUMNS)
        .single();
      if (error) throw toApiError(error, 'Could not send the report');
      // The AI fills ai_suggestion in the background; until the function is deployed this fails quietly.
      void client.functions.invoke('triage-incident', { body: { incident_id: row.id } }).catch(() => {});
      return (await withPhotoUrls([row]))[0]!;
    },

    async listIncidents(eventId, filter) {
      let query = client.from('incidents').select(INCIDENT_COLUMNS).eq('event_id', eventId);
      if (filter?.status?.length) query = query.in('status', filter.status);
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw toApiError(error, 'Could not load the incidents');
      return withPhotoUrls(data ?? []);
    },

    // Read first, then update without RETURNING: a lead who hands an incident to another team
    // may not be able to see the row afterwards, and RETURNING would then fail.
    async updateIncident(incidentId, patch) {
      const data = parseInput(incidentUpdateSchema, patch);
      const changes = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
      const { data: current, error: readError } = await client
        .from('incidents')
        .select(INCIDENT_COLUMNS)
        .eq('id', incidentId)
        .maybeSingle();
      if (readError) throw toApiError(readError, 'Could not load the incident');
      if (!current) throw new RedirectApiError('Incident not found.', 'not_found');
      if (Object.keys(changes).length === 0) return (await withPhotoUrls([current]))[0]!;
      const { error, count } = await client
        .from('incidents')
        .update(changes, { count: 'exact' })
        .eq('id', incidentId);
      if (error) throw toApiError(error, 'Could not update the incident');
      if (!count) throw new RedirectApiError("This incident is not your team's.", 'forbidden');
      return (await withPhotoUrls([{ ...current, ...changes }]))[0]!;
    },

    subscribeToIncidents(eventId, callback) {
      const channel = client
        .channel(channelName(`incidents:${eventId}`))
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'incidents', filter: `event_id=eq.${eventId}` },
          (payload) => {
            if (payload.eventType === 'DELETE') return;
            void withPhotoUrls([payload.new as Record<string, unknown>]).then(([incident]) => callback(incident!));
          },
        )
        .subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}

export function mockIncidents(store: MockStore = mockStore): IncidentsApi {
  function save(incident: Incident) {
    store.incidents = store.incidents.some((i) => i.id === incident.id)
      ? store.incidents.map((i) => (i.id === incident.id ? incident : i))
      : [incident, ...store.incidents];
    emit(store, 'incidents', incident);
  }

  return {
    async reportIncident(eventId, input, photo) {
      await delay();
      const me = requireMockMember(store);
      const data = parseInput(incidentInputSchema, input);
      const incident: Incident = {
        id: newMockId(),
        event_id: eventId,
        reporter_id: me.user_id,
        category: data.category,
        description: data.description,
        photo_path: photo ? `mock/${newMockId()}.jpg` : null,
        photo_url: photo ? mockFileUrl(photo, 'Incident photo') : null,
        x: data.x ?? null,
        y: data.y ?? null,
        severity: null,
        status: 'open',
        assigned_team_id: null,
        ai_suggestion: null,
        created_at: nowIso(),
      };
      save(incident);
      setTimeout(() => {
        const current = store.incidents.find((i) => i.id === incident.id);
        if (!current || current.ai_suggestion) return;
        const rule = MOCK_TRIAGE[current.category];
        const ai_suggestion: AiSuggestion = {
          severity: rule.severity,
          category: current.category,
          team_id: rule.team_id,
          reasoning: rule.why,
        };
        save({ ...current, ai_suggestion });
      }, AI_DELAY_MS);
      return incident;
    },

    async listIncidents(eventId, filter) {
      await delay();
      const me = requireMockMember(store);
      return store.incidents
        .filter((i) => i.event_id === eventId)
        .filter((i) => {
          if (me.role === 'organizer') return true;
          if (i.reporter_id === me.user_id) return true;
          return me.role === 'lead' && me.team_id !== null && i.assigned_team_id === me.team_id;
        })
        .filter((i) => !filter?.status?.length || filter.status.includes(i.status))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async updateIncident(incidentId, patch) {
      await delay();
      const me = requireMockRole(store, ['organizer', 'lead']);
      const data = parseInput(incidentUpdateSchema, patch);
      const incident = findOrThrow(store.incidents, (i) => i.id === incidentId, 'Incident');
      if (me.role === 'lead' && incident.assigned_team_id !== me.team_id && incident.reporter_id !== me.user_id) {
        throw new RedirectApiError("This incident is not your team's.", 'forbidden');
      }
      const updated: Incident = {
        ...incident,
        ...(data.category !== undefined && { category: data.category }),
        ...(data.severity !== undefined && { severity: data.severity }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.assigned_team_id !== undefined && { assigned_team_id: data.assigned_team_id }),
      };
      save(updated);
      return updated;
    },

    subscribeToIncidents(eventId, callback) {
      return listen(store, 'incidents', (incident) => {
        if (incident.event_id === eventId) callback(incident);
      });
    },
  };
}
