import type { Incident } from '../types/domain';
import { EVENT_ID, TEAM_IDS, USER_IDS, incidentId } from './ids';

const MIN = 60 * 1000;

export function buildMockIncidents(now: number): Incident[] {
  const ago = (m: number) => new Date(now - m * MIN).toISOString();
  return [
    {
      id: incidentId(1),
      event_id: EVENT_ID,
      reporter_id: USER_IDS.volunteer,
      category: 'cleanliness',
      description: 'Spilled drinks and broken cups next to Taco Wave.',
      photo_path: null,
      photo_url: null,
      x: 0.51,
      y: 0.18,
      severity: null,
      status: 'open',
      assigned_team_id: null,
      ai_suggestion: {
        severity: 'low',
        category: 'cleanliness',
        team_id: TEAM_IDS.infoWater,
        reasoning: 'Broken glass in a busy food area: low risk, but should be cleared soon by the team closest to it.',
      },
      created_at: ago(25),
    },
    {
      id: incidentId(2),
      event_id: EVENT_ID,
      reporter_id: USER_IDS.vlad,
      category: 'medical',
      description: 'Person fainted at the Main Stage barrier, conscious now.',
      photo_path: null,
      photo_url: null,
      x: 0.68,
      y: 0.24,
      severity: 'high',
      status: 'ack',
      assigned_team_id: TEAM_IDS.medical,
      ai_suggestion: {
        severity: 'high',
        category: 'medical',
        team_id: TEAM_IDS.medical,
        reasoning: 'Loss of consciousness in a dense crowd needs a medic on site.',
      },
      created_at: ago(50),
    },
    {
      id: incidentId(3),
      event_id: EVENT_ID,
      reporter_id: USER_IDS.lead,
      category: 'technical',
      description: 'Fence panel loose next to the North Entrance.',
      photo_path: null,
      photo_url: null,
      x: 0.16,
      y: 0.22,
      severity: null,
      status: 'open',
      assigned_team_id: null,
      ai_suggestion: {
        severity: 'medium',
        category: 'technical',
        team_id: TEAM_IDS.stageCrew,
        reasoning: 'A loose fence at a gate can be pushed over by the queue; Stage Crew has the tools.',
      },
      created_at: ago(5),
    },
  ];
}
