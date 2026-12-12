import type { ChatMessage, CleanupPlan, Recap, ShiftBriefing } from '../types/domain';
import type { AssistantMode } from '../types/enums';
import { newMockId } from '../mocks/ids';
import { currentMembership, delay, mockStore, nowIso, type MockStore } from '../mocks/store';
import { isPointInPolygon } from '../utils/map';
import { rankExits } from '../utils/exits';
import { dayKey, formatRange, formatTime, isNow, withDelay } from '../utils/time';
import { RedirectApiError } from './errors';
import { findOrThrow, requireMockMember, requireMockRole } from './helpers';

export interface AiApi {
  /** "Ask Redirect": answers only from the event's data. Fan mode never sees crew-only data. */
  askAssistant(eventId: string, messages: ChatMessage[], mode: AssistantMode): Promise<ChatMessage>;
  /** 3-4 line briefing for the start of a shift. */
  getShiftBriefing(shiftId: string): Promise<ShiftBriefing>;
  /** Organizer: proposes volunteers per cleanup zone and saves it in cleanup_zones.ai_plan. */
  suggestCleanupPlan(eventId: string): Promise<CleanupPlan>;
  /** Organizer: writes the title and slide captions from the day's highlights; saves a draft recap. */
  generateRecapDraft(eventId: string, day: string): Promise<Recap>;
}

const thinking = () => new Promise((resolve) => setTimeout(resolve, 900));

export function mockAi(store: MockStore = mockStore): AiApi {
  const artistName = (artistId: string) => store.artists.find((a) => a.id === artistId)?.name ?? 'Unknown artist';
  const poiName = (poiId: string | null) => store.pois.find((p) => p.id === poiId)?.name ?? 'the venue';

  /** Keyword answers built from the mock data, so the demo works offline. */
  function answer(question: string, mode: AssistantMode): string {
    const q = question.toLowerCase();
    const now = Date.now();
    const performances = store.performances.map(withDelay);

    if (/(playing|live|now|on stage)/.test(q)) {
      const live = performances.filter((p) => isNow(p, now));
      if (!live.length) return "Nothing is playing right now. Check the line-up for what's next.";
      return live.map((p) => `${artistName(p.artist_id)} is on ${poiName(p.stage_poi_id)} until ${formatTime(p.ends_at)}.`).join(' ');
    }
    if (/(next|later|after)/.test(q)) {
      const next = performances
        .filter((p) => new Date(p.starts_at).getTime() > now)
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
        .slice(0, 3);
      return next.length
        ? `Coming up: ${next.map((p) => `${artistName(p.artist_id)} (${poiName(p.stage_poi_id)}, ${formatRange(p)})`).join('; ')}.`
        : "That's all for tonight.";
    }
    const kinds: [RegExp, string, string][] = [
      [/(water|drink|refill)/, 'water', 'Water refills are free at'],
      [/(toilet|wc|bathroom|restroom)/, 'wc', 'Toilets are at'],
      [/(medic|first aid|hurt|doctor)/, 'medic', 'First aid is at'],
      [/(food|eat|hungry|burger|pizza|taco)/, 'food', 'You can eat at'],
    ];
    for (const [pattern, kind, intro] of kinds) {
      if (pattern.test(q)) {
        const places = store.pois.filter((p) => p.kind === kind && p.is_public).map((p) => p.name);
        return `${intro}: ${places.join(', ')}.`;
      }
    }
    if (/(exit|leave|go home|way out|gate)/.test(q)) {
      const best = rankExits(
        store.pois.filter((p) => p.kind === 'exit').flatMap((poi) => {
          const gate = store.gateStatuses.find((g) => g.poi_id === poi.id);
          return gate ? [{ poi, gate }] : [];
        }),
        { x: 0.47, y: 0.3 },
      )[0];
      return best && best.total_min !== null
        ? `${best.poi.name} is the quickest right now: about ${best.gate.wait_min} min of queue. ${best.poi.description ?? ''}`.trim()
        : 'All exits are closed at the moment, ask at the Info Point.';
    }
    if (mode === 'crew' && /(task|todo|what should i do)/.test(q)) {
      const me = currentMembership(store);
      const open = store.tasks.filter((t) => t.assignee_id === me?.user_id && t.status !== 'done');
      return open.length ? `Your open tasks: ${open.map((t) => t.title).join('; ')}.` : 'You have no open tasks.';
    }
    return "I don't know that one, please ask at the Info Point.";
  }

  return {
    async askAssistant(eventId, messages, mode) {
      await thinking();
      if (eventId !== store.event.id) throw new RedirectApiError('Event not found.', 'not_found');
      if (mode === 'crew') requireMockMember(store);
      const question = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
      return { role: 'assistant', content: answer(question, mode) };
    },

    async getShiftBriefing(shiftId) {
      await thinking();
      const me = requireMockMember(store);
      const shift = findOrThrow(store.shifts, (s) => s.id === shiftId, 'Shift');
      const tasks = store.tasks.filter((t) => t.shift_id === shiftId && t.assignee_id === me.user_id && t.status !== 'done');
      const lastAlert = store.alerts
        .filter((a) => a.event_id === shift.event_id && (a.audience.team_ids?.includes(shift.team_id) || !a.audience.team_ids?.length))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
      const lines = [
        `You're on "${shift.title}" at ${poiName(shift.post_poi_id)}, ${formatRange(shift)}.`,
        tasks.length ? `First up: ${tasks[0]!.title}${tasks.length > 1 ? ` (+${tasks.length - 1} more)` : ''}.` : 'No open tasks yet, check in with your lead.',
        lastAlert ? `Latest alert: ${lastAlert.title}.` : 'No alerts for your team so far.',
        'Stay hydrated and keep your radio on channel 1.',
      ];
      return { shift_id: shiftId, text: lines.join('\n'), generated_at: nowIso() };
    },

    async suggestCleanupPlan(eventId) {
      await thinking();
      requireMockRole(store, ['organizer']);
      const volunteers = store.memberships.filter(
        (m) => m.event_id === eventId && (m.role === 'volunteer' || m.role === 'staff'),
      ).length;
      const zones = store.cleanupZones.filter((c) => c.event_id === eventId);
      const weights = zones.map((c) => {
        const zone = store.zones.find((z) => z.id === c.zone_id);
        const incidents = zone
          ? store.incidents.filter((i) => i.x !== null && i.y !== null && isPointInPolygon({ x: i.x, y: i.y }, zone.polygon)).length
          : 0;
        return { c, zone, incidents, weight: (zone?.area_weight ?? 1) * (1 + 0.3 * incidents) };
      });
      const total = weights.reduce((s, w) => s + w.weight, 0) || 1;
      // Largest-remainder rounding so the numbers add up to the available volunteers.
      const raw = weights.map((w) => ({ ...w, exact: (w.weight / total) * volunteers }));
      const plan = raw.map((w) => ({ ...w, volunteers: Math.floor(w.exact) }));
      let left = volunteers - plan.reduce((s, p) => s + p.volunteers, 0);
      [...plan].sort((a, b) => (b.exact % 1) - (a.exact % 1)).forEach((p) => {
        if (left > 0) {
          p.volunteers += 1;
          left -= 1;
        }
      });
      const result: CleanupPlan = {
        zones: plan.map((p) => ({
          cleanup_zone_id: p.c.id,
          volunteers: p.volunteers,
          reasoning: `${p.zone?.name ?? 'Zone'}: size ${p.zone?.area_weight ?? 1}${p.incidents ? `, ${p.incidents} incident(s) tonight` : ''}.`,
        })),
      };
      store.cleanupZones = store.cleanupZones.map((c) => {
        const z = result.zones.find((r) => r.cleanup_zone_id === c.id);
        return z ? { ...c, ai_plan: { volunteers: z.volunteers, reasoning: z.reasoning } } : c;
      });
      return result;
    },

    async generateRecapDraft(eventId, day) {
      await thinking();
      requireMockRole(store, ['organizer']);
      const highlights = store.moments
        .filter((m) => m.event_id === eventId && m.is_highlight && dayKey(m.taken_at) === day)
        .sort((a, b) => a.sort - b.sort);
      if (!highlights.length) throw new RedirectApiError('Mark at least one moment as a highlight first.', 'invalid_input');
      const slides = highlights.map((m) => {
        const performance = store.performances.find((p) => p.id === m.performance_id);
        const where = performance ? `${artistName(performance.artist_id)}, ${poiName(performance.stage_poi_id)}` : 'Echo Fields';
        return { moment_id: m.id, ai_caption: `${formatTime(m.taken_at)}, ${where}: ${m.caption ?? 'a night to remember'}.` };
      });
      const existing = store.recaps.find((r) => r.event_id === eventId && r.day === day);
      const recap: Recap = {
        id: existing?.id ?? newMockId(),
        event_id: eventId,
        day,
        title: existing?.title ?? 'About Last Night at Echo Fields',
        slides,
        status: 'draft',
        published_at: null,
      };
      store.recaps = existing ? store.recaps.map((r) => (r.id === recap.id ? recap : r)) : [...store.recaps, recap];
      return recap;
    },
  };
}
