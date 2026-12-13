// Signs in with every demo account against the real project and checks what RLS lets each one see.
//   pnpm db:rls-check      (reads the URL and anon key from apps/web/.env.local)
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  readFileSync(join(__dirname, '..', '..', 'apps', 'web', '.env.local'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const URL = env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const PASSWORD = 'echofields2026';
const EVENT = '00000000-0000-4000-8001-000000000001';
const ENTRANCE = '00000000-0000-4000-8003-000000000001';
const MEDICAL = '00000000-0000-4000-8003-000000000004';
const EXIT_A = '00000000-0000-4000-8005-000000000017';
const EXIT_B = '00000000-0000-4000-8005-000000000018';

let failures = 0;
function check(who: string, label: string, ok: boolean, detail: unknown = '') {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${who}] ${label}`, detail === '' ? '' : detail);
}

async function count(c: SupabaseClient, table: string, filter?: (q: any) => any): Promise<number> {
  let q = c.from(table).select('*', { count: 'exact', head: true });
  if (filter) q = filter(q);
  const { count: n, error } = await q;
  if (error) return -1;
  return n ?? 0;
}

const client = () => createClient(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });

async function as(email: string | null) {
  const c = client();
  if (email === null) {
    const { error } = await c.auth.signInAnonymously();
    if (error) throw error;
  } else {
    const { error } = await c.auth.signInWithPassword({ email, password: PASSWORD });
    if (error) throw new Error(`${email}: ${error.message}`);
  }
  return c;
}

async function main() {
  // Not signed in: only the event row.
  const anon = client();
  check('anon', 'reads the event', (await count(anon, 'events')) === 1);
  check('anon', 'no pois', (await count(anon, 'pois')) <= 0);

  // Festival-goer (anonymous sign-in).
  const fan = await as(null);
  check('fan', 'public pois only', (await count(fan, 'pois')) === 29 && (await count(fan, 'pois', (q) => q.eq('is_public', false))) === 0);
  check('fan', 'line-up', (await count(fan, 'performances')) === 19 && (await count(fan, 'artists')) === 19);
  check('fan', 'public alerts only', (await count(fan, 'alerts')) === 2);
  check('fan', 'public info only', (await count(fan, 'info_pages')) === 3 && (await count(fan, 'contacts')) === 2);
  check('fan', 'no crew data', (await count(fan, 'shifts')) === 0 && (await count(fan, 'tasks')) === 0 && (await count(fan, 'incidents')) === 0 && (await count(fan, 'event_members')) === 0);
  check('fan', 'gates readable', (await count(fan, 'gate_status')) === 3);
  check('fan', 'published recap + its moments', (await count(fan, 'recaps')) === 1 && (await count(fan, 'moments')) === 6);
  check('fan', 'cannot read invite codes', (await count(fan, 'invite_codes')) === 0);
  const fanAlert = await fan.from('alerts').insert({ event_id: EVENT, title: 'x', body: 'y' });
  check('fan', 'cannot send alerts', !!fanAlert.error);

  // Volunteer.
  const vol = await as('volunteer@redirect.demo');
  check('volunteer', 'all pois incl. posts', (await count(vol, 'pois')) === 33);
  check('volunteer', 'crew + team + public alerts', (await count(vol, 'alerts')) === 4);
  check('volunteer', 'only own team tasks', (await count(vol, 'tasks')) === 13, await count(vol, 'tasks'));
  check('volunteer', 'only incidents they reported', (await count(vol, 'incidents')) === 1);
  check('volunteer', 'crew info', (await count(vol, 'info_pages')) === 6);
  check('volunteer', 'only own cleanup + setup assignments', (await count(vol, 'cleanup_assignments')) === 2);
  check('volunteer', 'cannot read invite codes', (await count(vol, 'invite_codes')) === 0);
  const volId = (await vol.auth.getUser()).data.user!.id;
  // The demo volunteer has a shift on each festival day; check in to one of them.
  const { data: volShifts } = await vol.from('shift_assignments').select('shift_id').eq('user_id', volId).order('shift_id').limit(1);
  const checkIn = await vol
    .from('shift_assignments')
    .update({ checked_in_at: new Date().toISOString() })
    .eq('user_id', volId)
    .eq('shift_id', volShifts?.[0]?.shift_id ?? '')
    .select();
  check('volunteer', 'can check in', !checkIn.error && checkIn.data?.length === 1, checkIn.error?.message);
  const newIncident = await vol
    .from('incidents')
    .insert({ event_id: EVENT, reporter_id: volId, category: 'other', description: 'RLS check' })
    .select('id')
    .single();
  check('volunteer', 'can report an incident', !newIncident.error, newIncident.error?.message);
  const sendAlert = await vol.from('alerts').insert({ event_id: EVENT, title: 'x', body: 'y' });
  check('volunteer', 'cannot send alerts', !!sendAlert.error);
  const gate = await vol.from('gate_status').update({ wait_min: 1 }).eq('poi_id', EXIT_A).select();
  check('volunteer', 'cannot update an exit they are not posted at', !gate.error && gate.data?.length === 0);

  // Staff posted at Exit A.
  const staff = await as('staff@redirect.demo');
  const own = await staff.from('gate_status').update({ queue_level: 'high', wait_min: 30 }).eq('poi_id', EXIT_A).select();
  check('staff', 'updates own exit', own.data?.length === 1 && own.data[0].updated_by !== null, own.error?.message);
  const other = await staff.from('gate_status').update({ is_open: false }).eq('poi_id', EXIT_B).select();
  check('staff', 'cannot update another exit', other.data?.length === 0);

  // Lead of Entrance.
  const lead = await as('lead@redirect.demo');
  check('lead', 'incidents of own team (incl. volunteer report)', (await count(lead, 'incidents')) === 3, await count(lead, 'incidents'));
  const teamAlert = await lead.from('alerts').insert({ event_id: EVENT, title: 'Team', body: 'Hi', audience: { team_ids: [ENTRANCE] } });
  check('lead', 'alert to own team', !teamAlert.error, teamAlert.error?.message);
  const otherAlert = await lead.from('alerts').insert({ event_id: EVENT, title: 'Med', body: 'Hi', audience: { team_ids: [MEDICAL] } });
  check('lead', 'no alert to another team', !!otherAlert.error);
  const publicAlert = await lead.from('alerts').insert({ event_id: EVENT, title: 'All', body: 'Hi', audience: { is_public: true } });
  check('lead', 'no public alert', !!publicAlert.error);
  check('lead', 'sees all cleanup + setup assignments', (await count(lead, 'cleanup_assignments')) === 7);

  // Seller of the two Fizzwave stands (activations 3 and 6).
  const ACT = (n: number) => `00000000-0000-4000-8012-${String(n).padStart(12, '0')}`;
  const seller = await as('seller@redirect.demo');
  const sellerId = (await seller.auth.getUser()).data.user!.id;
  check('fan', 'active offers only', (await count(fan, 'offers')) === 5 && (await count(fan, 'offers', (q) => q.eq('is_active', false))) === 0);
  check('fan', 'no claims of others', (await count(fan, 'offer_claims')) === 0);
  check('seller', 'all active offers + own inactive one', (await count(seller, 'offers')) === 6);
  check('seller', 'claims of own stands only', (await count(seller, 'offer_claims')) === 2);
  check('lead', 'no claims of others', (await count(lead, 'offer_claims')) === 0);
  const now = Date.now();
  const offerRow = (activation: number) => ({ event_id: EVENT, activation_id: ACT(activation), title: 'RLS check', value_label: 'X', starts_at: new Date(now).toISOString(), ends_at: new Date(now + 3600000).toISOString() });
  const otherStand = await seller.from('offers').insert(offerRow(1));
  check('seller', "cannot add offers to another stand", !!otherStand.error);
  const ownStand = await seller.from('offers').insert(offerRow(3)).select('id, event_id').single();
  check('seller', 'adds offers to own stand', !ownStand.error && ownStand.data?.event_id === EVENT, ownStand.error?.message);
  const fakeClaim = await seller.from('offer_claims').insert({ offer_id: ownStand.data?.id, event_id: EVENT, user_id: sellerId, code: 'AAAAAA' });
  check('seller', 'cannot insert claims directly', !!fakeClaim.error);
  const fanEdit = await fan.from('offers').update({ title: 'hacked' }).eq('activation_id', ACT(3)).select();
  check('fan', 'cannot edit offers', !fanEdit.error && fanEdit.data?.length === 0);
  const leadEdit = await lead.from('offers').update({ title: 'hacked' }).eq('activation_id', ACT(3)).select();
  check('lead', 'cannot edit offers', !leadEdit.error && leadEdit.data?.length === 0);
  const queueOther = await seller.from('activations').update({ queue_level: 'high' }).eq('id', ACT(1)).select();
  check('seller', "cannot set another stand's queue", !queueOther.error && queueOther.data?.length === 0);
  const titleOwn = await seller.from('activations').update({ title: 'hacked' }).eq('id', ACT(3));
  check('seller', 'cannot rename own stand (guard)', titleOwn.error?.code === '42501', titleOwn.error?.code);
  const phaseSetup = await seller.from('events').update({ phase: 'setup' }).eq('id', EVENT).select();
  check('seller', 'cannot change the phase', phaseSetup.data?.length === 0);
  if (ownStand.data) await seller.from('offers').delete().eq('id', ownStand.data.id);

  // Organizer.
  const org = await as('organizer@redirect.demo');
  check('organizer', 'all incidents', (await count(org, 'incidents')) === 4);
  check('organizer', 'invite codes', (await count(org, 'invite_codes')) === 4);
  check('organizer', 'all offers and claims', (await count(org, 'offers')) === 6 && (await count(org, 'offer_claims')) === 3);
  const setupPhase = await org.from('events').update({ phase: 'setup' }).eq('id', EVENT).select('phase');
  check('organizer', "phase 'setup' allowed", setupPhase.data?.[0]?.phase === 'setup', setupPhase.error?.message);
  check('organizer', 'draft and published recaps + all moments', (await count(org, 'moments')) === 8);
  const phase = await org.from('events').update({ phase: 'live' }).eq('id', EVENT).select();
  check('organizer', 'can change the phase', phase.data?.length === 1, phase.error?.message);
  const nonOrgPhase = await lead.from('events').update({ phase: 'exit' }).eq('id', EVENT).select();
  check('lead', 'cannot change the phase', nonOrgPhase.data?.length === 0);

  // Undo the writes so the demo data stays as seeded.
  await org.from('incidents').delete().eq('description', 'RLS check');
  await org.from('alerts').delete().eq('title', 'Team');
  await org.from('gate_status').update({ queue_level: 'medium', wait_min: 12 }).eq('poi_id', EXIT_A);
  await org.from('shift_assignments').update({ checked_in_at: null }).eq('user_id', volId);

  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
