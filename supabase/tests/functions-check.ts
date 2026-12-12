// Calls the deployed Edge Functions with the demo accounts and checks the results.
//   cd packages/shared && pnpm exec tsx ../../supabase/tests/functions-check.ts
// Uses the Gemini free quota (one triage per run). Leaves the data as it found it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createRedirectApi } from '../../packages/shared/src';

const env = Object.fromEntries(
  readFileSync(join(__dirname, '..', '..', 'apps', 'web', '.env.local'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const EVENT = '00000000-0000-4000-8001-000000000001';
let failures = 0;
function check(who: string, label: string, ok: boolean, detail: unknown = '') {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${who}] ${label}`, detail === '' ? '' : detail);
}
async function client(email: string | null): Promise<SupabaseClient> {
  const c = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  if (email) await c.auth.signInWithPassword({ email, password: 'echofields2026' });
  else await c.auth.signInAnonymously();
  return c;
}
async function invoke(c: SupabaseClient, name: string, body: object): Promise<{ status: number; data: any }> {
  const { data, error } = await c.functions.invoke(name, { body });
  if (!error) return { status: 200, data };
  const res = (error as { context?: Response }).context;
  return { status: res?.status ?? 0, data: await res?.json().catch(() => null) };
}

async function triage() {
  const vol = await client('volunteer@redirect.demo');
  const org = await client('organizer@redirect.demo');
  const fan = await client(null);
  const { data: teams } = await org.from('teams').select('id, name').eq('event_id', EVENT);
  // Insert directly (no api), so this test is the only one calling triage.
  const { data: me } = await vol.auth.getUser();
  const { data: incident, error } = await vol
    .from('incidents')
    .insert({ event_id: EVENT, reporter_id: me.user!.id, category: 'other', description: 'Functions check: a man collapsed near the Main Stage bar and is not responding.' })
    .select('id')
    .single();
  check('volunteer', 'reports an incident', !!incident, error?.message);
  if (!incident) return;
  check('fan', 'cannot triage it', (await invoke(fan, 'triage-incident', { incident_id: incident.id })).status === 403);
  const started = Date.now();
  const res = await invoke(vol, 'triage-incident', { incident_id: incident.id });
  const s = res.data?.ai_suggestion;
  check('volunteer', 'gets an AI suggestion', res.status === 200 && !!s, res.data);
  check('ai', 'valid shape', ['low', 'medium', 'high', 'critical'].includes(s?.severity) && typeof s?.reasoning === 'string');
  check('ai', 'severity high or critical', ['high', 'critical'].includes(s?.severity), s?.severity);
  check('ai', 'a real team (or none)', s?.team_id === null || (teams ?? []).some((t) => t.id === s?.team_id), (teams ?? []).find((t) => t.id === s?.team_id)?.name ?? s?.team_id);
  console.log(`      triage took ${Date.now() - started} ms`);
  const { data: row } = await org.from('incidents').select('ai_suggestion').eq('id', incident.id).single();
  check('organizer', 'saved on the incident', JSON.stringify(row?.ai_suggestion) === JSON.stringify(s));
  const again = await invoke(vol, 'triage-incident', { incident_id: incident.id });
  check('volunteer', 'second call reuses it', again.data?.cached === true);
  const del = await org.from('incidents').delete().eq('id', incident.id).select('id');
  check('organizer', 'cleanup', del.data?.length === 1);
}

async function push() {
  const org = await client('organizer@redirect.demo');
  const lead = await client('lead@redirect.demo');
  const staff = await client('staff@redirect.demo');
  // A fake token for staff: Expo answers with an error ticket, which still proves we got that far.
  const { data: staffUser } = await staff.auth.getUser();
  const { data: before } = await staff.from('profiles').select('push_token').eq('id', staffUser.user!.id).single();
  await createRedirectApi({ client: staff }).auth.savePushToken('ExponentPushToken[functions-check]');
  const { data: me } = await org.auth.getUser();
  const { data: alert } = await org
    .from('alerts')
    .insert({ event_id: EVENT, author_id: me.user!.id, title: 'Functions check', body: 'Push test', priority: 'critical', audience: { roles: ['staff'] } })
    .select('id')
    .single();
  check('lead', "cannot push the organizer's alert", (await invoke(lead, 'send-push', { alert_id: alert!.id })).status === 403);
  const res = await invoke(org, 'send-push', { alert_id: alert!.id });
  check('organizer', 'pushes to staff', res.status === 200 && res.data?.recipients >= 1, res.data);
  check('expo', 'Expo answered for the fake token', (res.data?.errors ?? []).length > 0 || res.data?.sent > 0, res.data?.errors);
  const again = await invoke(org, 'send-push', { alert_id: alert!.id });
  check('organizer', 'never twice', again.data?.already_pushed === true);
  const { error: rpcError } = await org.rpc('alert_push_tokens', { p_alert_id: alert!.id });
  check('organizer', 'recipient list is service-role only', !!rpcError, rpcError?.code);
  // Audience rules: compare recipient counts with and without the staff token.
  const newAlert = async (audience: object) => {
    const { data } = await org.from('alerts').insert({ event_id: EVENT, author_id: me.user!.id, title: 'Functions check', body: 'x', audience }).select('id').single();
    return (await invoke(org, 'send-push', { alert_id: data!.id })).data?.recipients as number;
  };
  const MEDICAL = { team_ids: ['00000000-0000-4000-8003-000000000004'] };
  const medicalWith = await newAlert(MEDICAL);
  const staffWith = await newAlert({ roles: ['staff'] });
  await createRedirectApi({ client: staff }).auth.savePushToken(null);
  const medicalWithout = await newAlert(MEDICAL);
  const staffWithout = await newAlert({ roles: ['staff'] });
  check('push', 'staff alert reaches staff', staffWith === staffWithout + 1, { staffWith, staffWithout });
  check('push', 'medical alert skips staff (Entrance)', medicalWith === medicalWithout, { medicalWith, medicalWithout });
  await createRedirectApi({ client: staff }).auth.savePushToken(before?.push_token ?? null);
  const del = await org.from('alerts').delete().like('title', 'Functions check%').select('id');
  check('organizer', 'cleanup', del.data?.length === 5);
}

async function joinEvent() {
  const org = await client('organizer@redirect.demo');
  const [guest1, guest2] = [await client(null), await client(null)];
  const api1 = createRedirectApi({ client: guest1 });
  const api2 = createRedirectApi({ client: guest2 });
  const errorCode = (p: Promise<unknown>) => p.then(() => 'ok', (e) => e?.code ?? String(e));
  const code = `FNCHECK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const { data: vol } = await org.from('invite_codes').select('team_id').eq('code', 'ECHO-VOL').single();
  const made = await org.from('invite_codes').insert({ code, event_id: EVENT, role: 'volunteer', team_id: vol!.team_id, max_uses: 1 });
  check('organizer', 'test code created', !made.error, made.error);
  const usedCount = async (c: string) => (await org.from('invite_codes').select('used_count').eq('code', c).single()).data?.used_count;

  const { data: g1 } = await guest1.auth.getUser();
  const m = await api1.auth.joinEvent(`  ${code.toLowerCase()} `);
  check('guest', 'joins with the code (trim + any case)', m.event_id === EVENT && m.user_id === g1.user!.id && m.role === 'volunteer' && m.team_id === vol!.team_id, m);
  check('guest', 'membership is readable', (await api1.auth.getMyMembership(EVENT))?.role === 'volunteer');
  check('guest', 'code used once', (await usedCount(code)) === 1);
  const again = await api1.auth.joinEvent(code);
  check('guest', 'joining again returns the same membership', again.role === 'volunteer' && (await usedCount(code)) === 1);
  check('guest 2', 'used-up code', (await errorCode(api2.auth.joinEvent(code))) === 'invalid_invite_code');
  check('guest 2', 'unknown code', (await errorCode(api2.auth.joinEvent('NOPE-NOPE'))) === 'invalid_invite_code');
  check('guest 2', 'still not a member', (await api2.auth.getMyMembership(EVENT)) === null);

  const volBefore = await usedCount('ECHO-VOL');
  const orgJoin = await createRedirectApi({ client: org }).auth.joinEvent('ECHO-VOL');
  check('organizer', 'existing member keeps the role', orgJoin.role === 'organizer' && (await usedCount('ECHO-VOL')) === volBefore, orgJoin);
  const anon = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  check('nobody', 'signed out is rejected', (await invoke(anon, 'join-event', { code })).status === 401);

  const delMember = await org.from('event_members').delete().eq('event_id', EVENT).eq('user_id', g1.user!.id).select('user_id');
  const delCode = await org.from('invite_codes').delete().eq('code', code).select('code');
  check('organizer', 'cleanup', delMember.data?.length === 1 && delCode.data?.length === 1);
}

async function main() {
  await joinEvent();
  await triage();
  await push();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exit(failures ? 1 : 0);
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
