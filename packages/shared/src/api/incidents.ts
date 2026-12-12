import type { AiSuggestion, Incident, Unsubscribe, UploadFile } from '../types/domain';
import type { IncidentCategory, IncidentSeverity, IncidentStatus } from '../types/enums';
import { TEAM_IDS, newMockId } from '../mocks/ids';
import { delay, emit, listen, mockStore, nowIso, type MockStore } from '../mocks/store';
import { incidentInputSchema, incidentUpdateSchema, type IncidentInput, type IncidentUpdate } from '../schemas/incident';
import { RedirectApiError } from './errors';
import { findOrThrow, mockFileUrl, parseInput, requireMockMember, requireMockRole } from './helpers';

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
