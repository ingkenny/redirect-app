// AI triage of a new incident: suggests severity, category and the team to send.
// Called by incidents.reportIncident right after the insert: POST { incident_id }.
// Writes incidents.ai_suggestion (the dashboard gets it through Realtime). Runs once per incident.
import { z } from 'npm:zod@4';
import { admin, callerId, roleIn } from '../_shared/admin-client.ts';
import { AiError, generateJson } from '../_shared/ai.ts';
import { json, preflight } from '../_shared/cors.ts';

const SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
const CATEGORIES = ['medical', 'security', 'crowd', 'technical', 'lost_found', 'cleanliness', 'other'] as const;

const suggestionSchema = z.object({
  severity: z.enum(SEVERITIES),
  category: z.enum(CATEGORIES),
  team_id: z.string().nullable(),
  reasoning: z.string().min(1).max(400),
});

const SYSTEM = `You triage incidents reported by crew at a music festival (a beach festival in Romania).
Pick the severity, the best category and the team that should respond.
Severity guide:
- critical: danger to life or many people (unconscious person, fire, crush, violence with weapons);
- high: someone hurt or at risk, or a problem that blocks an exit or a stage;
- medium: needs a response soon but nobody is in danger;
- low: can wait (lost item, small mess, minor technical issue).
Answer with JSON only: {"severity": ..., "category": ..., "team_id": one of the given team ids or null, "reasoning": one short sentence in English}.`;

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  try {
    const userId = await callerId(req);
    if (!userId) return json({ error: 'Please sign in first.' }, 401);
    const { incident_id } = await req.json().catch(() => ({}));
    if (typeof incident_id !== 'string') return json({ error: 'incident_id is required' }, 400);

    const { data: incident } = await admin
      .from('incidents')
      .select('id, event_id, reporter_id, category, description, x, y, ai_suggestion')
      .eq('id', incident_id)
      .maybeSingle();
    if (!incident) return json({ error: 'Incident not found.' }, 404);
    if (incident.reporter_id !== userId && !(await roleIn(incident.event_id, userId))) {
      return json({ error: "You don't have access to this." }, 403);
    }
    if (incident.ai_suggestion) return json({ ai_suggestion: incident.ai_suggestion, cached: true });

    const { data: teams } = await admin.from('teams').select('id, name').eq('event_id', incident.event_id);
    const teamList = (teams ?? []).map((t) => `- ${t.id}: ${t.name}`).join('\n') || '- (no teams)';
    const prompt = `Teams:\n${teamList}\n\nIncident reported as "${incident.category}":\n${incident.description}`;

    const suggestion = await generateJson({ system: SYSTEM, messages: prompt, maxOutputTokens: 2048 }, suggestionSchema);
    // Never trust an id the model made up.
    if (suggestion.team_id && !(teams ?? []).some((t) => t.id === suggestion.team_id)) suggestion.team_id = null;

    // Only the first triage is kept (two calls at once write once).
    const { data: saved } = await admin
      .from('incidents')
      .update({ ai_suggestion: suggestion })
      .eq('id', incident.id)
      .is('ai_suggestion', null)
      .select('ai_suggestion');
    return json({ ai_suggestion: saved?.[0]?.ai_suggestion ?? suggestion });
  } catch (e) {
    const status = e instanceof AiError ? e.status : 500;
    console.error('triage-incident', e);
    return json({ error: e instanceof Error ? e.message : 'Triage failed' }, status);
  }
});
