// Calls the real (Supabase) api namespaces with the demo accounts and checks the results.
//   cd packages/shared && pnpm exec tsx ../../supabase/tests/api-check.ts
// Leaves the data as it found it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { createRedirectApi, isRedirectApiError, type RedirectApi } from '../../packages/shared/src';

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

async function as(email: string | null): Promise<RedirectApi> {
  const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const api = createRedirectApi({ client });
  if (email) await api.auth.signIn(email, 'echofields2026');
  else await api.auth.signInAnonymously();
  return api;
}

async function errorCode(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return 'none';
  } catch (e) {
    return isRedirectApiError(e) ? e.code : 'not a RedirectApiError';
  }
}

async function map() {
  const fan = await as(null);
  const vol = await as('volunteer@redirect.demo');
  const lead = await as('lead@redirect.demo');
  const org = await as('organizer@redirect.demo');

  const all = await org.map.listPois(EVENT);
  const pub = all.filter((p) => p.is_public);
  check('organizer', 'all pois', all.length === 33, all.length);
  check('organizer', 'x/y are numbers', typeof all[0]?.x === 'number' && typeof all[0]?.y === 'number');
  check('organizer', 'publicOnly', (await org.map.listPois(EVENT, { publicOnly: true })).length === pub.length);
  check('fan', 'public pois only', (await fan.map.listPois(EVENT)).length === pub.length);
  check('volunteer', 'all pois incl. posts', (await vol.map.listPois(EVENT)).length === all.length);
  const zones = await fan.map.listZones(EVENT);
  check('fan', 'zones', zones.length === 7 && typeof zones[0]?.area_weight === 'number', zones.length);

  const zone = await org.map.upsertZone({
    event_id: EVENT,
    name: 'API check zone',
    polygon: [{ x: 0.1, y: 0.1 }, { x: 0.2, y: 0.1 }, { x: 0.2, y: 0.2 }],
  });
  check('organizer', 'creates a zone', zone.name === 'API check zone' && zone.kind === 'general');
  const poi = await org.map.upsertPoi({ event_id: EVENT, name: 'API check', kind: 'info', x: 0.5, y: 0.5, zone_id: zone.id });
  check('organizer', 'creates a poi', poi.is_public && poi.zone_id === zone.id && poi.description === null);
  const moved = await org.map.upsertPoi({ ...poi, x: 0.6 });
  check('organizer', 'updates a poi', moved.id === poi.id && moved.x === 0.6);

  check('lead', 'cannot create a poi', (await errorCode(lead.map.upsertPoi({ event_id: EVENT, name: 'x', kind: 'info', x: 0, y: 0 }))) === 'forbidden');
  check('lead', 'cannot update a poi', (await errorCode(lead.map.upsertPoi({ ...poi, name: 'hacked' }))) === 'forbidden');
  check('fan', 'cannot delete a poi', (await errorCode(fan.map.deletePoi(poi.id))) === 'forbidden');
  check('organizer', 'invalid input', (await errorCode(org.map.upsertPoi({ ...poi, x: 2 }))) === 'invalid_input');

  await org.map.deleteZone(zone.id);
  const after = (await org.map.listPois(EVENT)).find((p) => p.id === poi.id);
  check('organizer', 'deleting a zone keeps its pois', after?.zone_id === null);
  await org.map.deletePoi(poi.id);
  check('organizer', 'deletes a poi', (await org.map.listPois(EVENT)).length === 33);
}

// The seed is generated from the mocks, so the mock api is the expected answer.
async function mockAs(email: string): Promise<RedirectApi> {
  const api = createRedirectApi({ mock: true });
  await api.auth.signIn(email, 'x');
  return api;
}
const ids = (items: { id: string }[]) => items.map((i) => i.id).sort().join(',');

async function crew() {
  const ENTRANCE = '00000000-0000-4000-8003-000000000001';
  const MEDICAL = '00000000-0000-4000-8003-000000000004';
  const vol = await as('volunteer@redirect.demo');
  const lead = await as('lead@redirect.demo');
  const org = await as('organizer@redirect.demo');
  const fan = await as(null);

  const now = await vol.crew.getMyCurrentShift(EVENT);
  const mockNow = await (await mockAs('volunteer@redirect.demo')).crew.getMyCurrentShift(EVENT);
  check('volunteer', 'current shift', !!now && now.shift.id === mockNow?.shift.id, now?.shift.title);
  check('volunteer', 'team, post and lead', now?.team.id === ENTRANCE && now.post?.id === mockNow?.post?.id && now.lead?.display_name === mockNow?.lead?.display_name, now?.lead);
  check('fan', 'no current shift', (await fan.crew.getMyCurrentShift(EVENT)) === null);

  const tasks = await vol.crew.listMyTasks(EVENT);
  const mockTasks = await (await mockAs('volunteer@redirect.demo')).crew.listMyTasks(EVENT);
  check('volunteer', 'my tasks', tasks.length > 0 && ids(tasks) === ids(mockTasks), tasks.length);

  const task = tasks[0]!;
  const next = task.status === 'done' ? 'todo' : 'done';
  check('volunteer', 'updates own task status', (await vol.crew.updateTaskStatus(task.id, next)).status === next);
  await vol.crew.updateTaskStatus(task.id, task.status);
  check('volunteer', 'cannot reassign own task', (await errorCode(vol.crew.reassignTask(task.id, null))) === 'forbidden');
  const leadReassign = await lead.crew.reassignTask(task.id, null).catch((e) => e);
  check('lead', 'reassigns a team task', leadReassign?.assignee_id === null, leadReassign?.message);
  await lead.crew.reassignTask(task.id, task.assignee_id);
  check('lead', 'reassign restored', (await vol.crew.listMyTasks(EVENT)).length === tasks.length);

  if (now) {
    const shiftId = now.shift.id;
    const before = now.assignment;
    check('volunteer', 'wrong QR code', (await errorCode(vol.crew.checkIn(shiftId, '00000000-0000-4000-8005-000000000001'))) === 'invalid_input');
    const received: string[] = [];
    const stop = org.crew.subscribeToCheckIns(EVENT, (a) => received.push(a.user_id));
    await new Promise((r) => setTimeout(r, 6000)); // let the channel join
    const inn = await vol.crew.checkIn(shiftId, now.shift.post_poi_id ?? undefined);
    check('volunteer', 'checks in', !!inn.checked_in_at && inn.checked_out_at === null);
    const out = await vol.crew.checkOut(shiftId);
    check('volunteer', 'checks out', !!out.checked_out_at);
    await new Promise((r) => setTimeout(r, 2500));
    check('organizer', 'realtime check-ins', received.filter((u) => u === inn.user_id).length >= 2, received.length);
    stop();
    check('fan', 'cannot check in', (await errorCode(fan.crew.checkIn(shiftId))) === 'not_found');
    // Put the assignment back as it was (the organizer may edit any assignment).
    const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    await client.auth.signInWithPassword({ email: 'organizer@redirect.demo', password: 'echofields2026' });
    const restore = await client
      .from('shift_assignments')
      .update({ checked_in_at: before.checked_in_at, checked_out_at: before.checked_out_at })
      .eq('shift_id', shiftId)
      .eq('user_id', before.user_id)
      .select();
    check('organizer', 'check-in restored', restore.data?.length === 1, restore.error?.message);
  }

  const team = await lead.crew.listTeamStatus(ENTRANCE);
  const mockTeam = await (await mockAs('lead@redirect.demo')).crew.listTeamStatus(ENTRANCE);
  check('lead', 'team status', team.members.length === mockTeam.members.length && team.members.every((m) => m.profile.display_name), team.members.length);
  check('lead', 'who is on shift now', team.members.filter((m) => m.current_shift).length === mockTeam.members.filter((m) => m.current_shift).length);
  check('lead', 'cannot see another team', (await errorCode(lead.crew.listTeamStatus(MEDICAL))) === 'forbidden');
  check('volunteer', 'cannot see team status', (await errorCode(vol.crew.listTeamStatus(ENTRANCE))) === 'forbidden');
  check('organizer', 'any team status', (await org.crew.listTeamStatus(MEDICAL)).members.length > 0);

  const recap = await vol.crew.getMyShiftRecap(EVENT);
  const mockRecap = await (await mockAs('volunteer@redirect.demo')).crew.getMyShiftRecap(EVENT);
  check('volunteer', 'shift recap', recap.tasks_closed === mockRecap.tasks_closed && recap.incidents_reported === mockRecap.incidents_reported && recap.zone_cleaned === mockRecap.zone_cleaned, recap);
}

async function incidents() {
  const MEDICAL = '00000000-0000-4000-8003-000000000004';
  const vol = await as('volunteer@redirect.demo');
  const lead = await as('lead@redirect.demo');
  const org = await as('organizer@redirect.demo');
  const fan = await as(null);

  const all = await org.incidents.listIncidents(EVENT);
  check('organizer', 'all incidents, newest first', all.length === 3 && all[0]!.created_at >= all[2]!.created_at, all.length);
  check('organizer', 'status filter', (await org.incidents.listIncidents(EVENT, { status: ['open'] })).every((i) => i.status === 'open'));
  check('fan', 'no incidents', (await fan.incidents.listIncidents(EVENT)).length === 0);
  const leadBefore = (await lead.incidents.listIncidents(EVENT)).length;

  const received: string[] = [];
  const stop = org.incidents.subscribeToIncidents(EVENT, (i) => received.push(i.status));
  await new Promise((r) => setTimeout(r, 6000));

  // A tiny valid PNG (1x1 px).
  const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64'));
  const photo = new Blob([png], { type: 'image/png' });
  check('fan', 'cannot report', (await errorCode(fan.incidents.reportIncident(EVENT, { category: 'other', description: 'API check' }))) !== 'none');
  check('volunteer', 'invalid input', (await errorCode(vol.incidents.reportIncident(EVENT, { category: 'other', description: 'x' }))) === 'invalid_input');
  const report = await vol.incidents.reportIncident(EVENT, { category: 'cleanliness', description: 'API check', x: 0.4, y: 0.6 }, photo);
  check('volunteer', 'reports with a photo', report.status === 'open' && report.x === 0.4 && !!report.photo_path?.startsWith(`${EVENT}/`));
  const photoRes = report.photo_url ? await fetch(report.photo_url) : null;
  check('volunteer', 'photo signed URL works', photoRes?.status === 200, photoRes?.status);
  check('volunteer', 'sees own report', (await vol.incidents.listIncidents(EVENT)).some((i) => i.id === report.id));
  check('lead', 'sees the team report', (await lead.incidents.listIncidents(EVENT)).length === leadBefore + 1);
  check('organizer', 'seed placeholder URLs unchanged', (await org.incidents.listIncidents(EVENT)).every((i) => !i.photo_path || !!i.photo_url));

  check('volunteer', 'cannot update', (await errorCode(vol.incidents.updateIncident(report.id, { status: 'ack' }))) === 'forbidden');
  const acked = await lead.incidents.updateIncident(report.id, { status: 'ack', severity: 'low' });
  check('lead', 'acknowledges', acked.status === 'ack' && acked.severity === 'low' && acked.description === 'API check');
  const handed = await lead.incidents.updateIncident(report.id, { assigned_team_id: MEDICAL }).catch((e) => e);
  check('lead', 'hands it to another team', handed?.assigned_team_id === MEDICAL, handed?.message);
  check('organizer', 'invalid update', (await errorCode(org.incidents.updateIncident(report.id, { status: 'nope' as never }))) === 'invalid_input');
  check('organizer', 'unknown incident', (await errorCode(org.incidents.updateIncident('00000000-0000-4000-8009-000000000999', { status: 'ack' }))) === 'not_found');
  await new Promise((r) => setTimeout(r, 2500));
  check('organizer', 'realtime: new + updated', received.includes('open') && received.includes('ack'), received);
  stop();

  // Clean up: the organizer may delete incidents (0006) and photos (0008).
  const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  await client.auth.signInWithPassword({ email: 'organizer@redirect.demo', password: 'echofields2026' });
  const delRow = await client.from('incidents').delete().eq('description', 'API check').select('id');
  const delPhoto = await client.storage.from('incident-photos').remove([report.photo_path!]);
  check('organizer', 'cleanup', delRow.data?.length === 1 && delPhoto.data?.length === 1, delRow.error?.message ?? delPhoto.error?.message);
}

async function main() {
  await map();
  await crew();
  await incidents();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
