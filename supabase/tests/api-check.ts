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

  // Zone crowd
  const crowd = await fan.map.listZoneCrowd(EVENT);
  const mockCrowd = await (await mockAs('organizer@redirect.demo')).map.listZoneCrowd(EVENT);
  const levels = (list: typeof crowd) => list.map((c) => `${c.zone_id}:${c.level}`).sort().join(',');
  check('fan', 'zone crowd like the mock', crowd.length === 7 && levels(crowd) === levels(mockCrowd), crowd.length);
  const target = crowd[0]!;
  const received: string[] = [];
  const stop = fan.map.subscribeToZoneCrowd(EVENT, (c) => received.push(`${c.zone_id}:${c.level}`));
  await new Promise((r) => setTimeout(r, 6000));
  const other = target.level === 'high' ? 'low' : 'high';
  const updated = await lead.map.updateZoneCrowd(target.zone_id, { level: other });
  check('lead', 'sets zone crowd', updated.level === other && updated.updated_at > target.updated_at);
  check('volunteer', 'cannot set zone crowd', (await errorCode(vol.map.updateZoneCrowd(target.zone_id, { level: 'low' }))) === 'forbidden');
  check('fan', 'cannot set zone crowd', (await errorCode(fan.map.updateZoneCrowd(target.zone_id, { level: 'low' }))) === 'forbidden');
  check('organizer', 'invalid level', (await errorCode(org.map.updateZoneCrowd(target.zone_id, { level: 'huge' as never }))) === 'invalid_input');
  check('organizer', 'unknown zone', (await errorCode(org.map.updateZoneCrowd('00000000-0000-4000-8004-000000000999', { level: 'low' }))) !== 'none');
  await org.map.updateZoneCrowd(target.zone_id, { level: target.level });
  await new Promise((r) => setTimeout(r, 2500));
  stop();
  check('fan', 'live zone crowd', received.includes(`${target.zone_id}:${other}`) && received.includes(`${target.zone_id}:${target.level}`), received);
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
  const teamTasks = await lead.crew.listTeamTasks(ENTRANCE);
  const mockTeamTasks = await (await mockAs('lead@redirect.demo')).crew.listTeamTasks(ENTRANCE);
  check('lead', 'team tasks like the mock', teamTasks.length > 0 && teamTasks.map((t) => t.id).join() === mockTeamTasks.map((t) => t.id).join(), teamTasks.length);
  check('lead', 'team tasks of several people', new Set(teamTasks.map((t) => t.assignee_id)).size > 1);
  check('lead', 'cannot list another team', (await errorCode(lead.crew.listTeamTasks(MEDICAL))) === 'forbidden');
  check('volunteer', 'cannot list team tasks', (await errorCode(vol.crew.listTeamTasks(ENTRANCE))) === 'forbidden');
  check('fan', 'cannot list team tasks', (await errorCode(fan.crew.listTeamTasks(ENTRANCE))) === 'forbidden');
  check('organizer', 'any team tasks', (await org.crew.listTeamTasks(MEDICAL)).length === (await (await mockAs('organizer@redirect.demo')).crew.listTeamTasks(MEDICAL)).length);
  const othersTask = teamTasks.find((t) => t.assignee_id !== null && t.assignee_id !== task.assignee_id);
  if (othersTask) {
    const moved = await lead.crew.reassignTask(othersTask.id, task.assignee_id);
    check('lead', "reassigns someone else's task", moved.assignee_id === task.assignee_id);
    await lead.crew.reassignTask(othersTask.id, othersTask.assignee_id);
  } else check('lead', 'team has a task of someone else', false);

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

async function alerts() {
  const ENTRANCE = '00000000-0000-4000-8003-000000000001';
  const MEDICAL = '00000000-0000-4000-8003-000000000004';
  const vol = await as('volunteer@redirect.demo');
  const lead = await as('lead@redirect.demo');
  const org = await as('organizer@redirect.demo');
  const fan = await as(null);

  for (const [who, api, email] of [['volunteer', vol, 'volunteer@redirect.demo'], ['lead', lead, 'lead@redirect.demo'], ['organizer', org, 'organizer@redirect.demo']] as const) {
    const real = await api.alerts.listAlerts(EVENT);
    const expected = await (await mockAs(email)).alerts.listAlerts(EVENT);
    check(who, 'alerts like the mock', ids(real) === ids(expected), `${real.length} vs ${expected.length}`);
  }
  const fanList = await fan.alerts.listAlerts(EVENT);
  check('fan', 'public alerts only', fanList.length > 0 && fanList.every((a) => a.audience.is_public));
  const volPublic = await vol.alerts.listAlerts(EVENT, { publicOnly: true });
  check('volunteer', 'publicOnly', ids(volPublic) === ids(fanList));

  const got: Record<string, string[]> = { vol: [], fan: [], fanPublic: [], org: [] };
  const stops = [
    vol.alerts.subscribeToAlerts(EVENT, (a) => got.vol!.push(a.title)),
    fan.alerts.subscribeToAlerts(EVENT, (a) => got.fan!.push(a.title)),
    vol.alerts.subscribeToAlerts(EVENT, (a) => got.fanPublic!.push(a.title), { publicOnly: true }),
    org.alerts.subscribeToAlerts(EVENT, (a) => got.org!.push(a.title)),
  ];
  await new Promise((r) => setTimeout(r, 6000));

  const team = await lead.alerts.sendAlert(EVENT, { title: 'API check team', body: 'Hi', audience: { team_ids: [ENTRANCE] } });
  check('lead', 'sends to own team', team.priority === 'info' && team.author_id !== null);
  check('lead', 'not to another team', (await errorCode(lead.alerts.sendAlert(EVENT, { title: 'API check x', body: 'x', audience: { team_ids: [MEDICAL] } }))) === 'forbidden');
  check('lead', 'not to everyone', (await errorCode(lead.alerts.sendAlert(EVENT, { title: 'API check x', body: 'x' }))) === 'forbidden');
  check('volunteer', 'cannot send', (await errorCode(vol.alerts.sendAlert(EVENT, { title: 'API check x', body: 'x', audience: { team_ids: [ENTRANCE] } }))) === 'forbidden');
  check('organizer', 'invalid input', (await errorCode(org.alerts.sendAlert(EVENT, { title: '', body: 'x' }))) === 'invalid_input');
  await org.alerts.sendAlert(EVENT, { title: 'API check medical', body: 'x', audience: { team_ids: [MEDICAL] } });
  await org.alerts.sendAlert(EVENT, { title: 'API check public', body: 'x', priority: 'warning', audience: { is_public: true } });
  await new Promise((r) => setTimeout(r, 3000));
  stops.forEach((stop) => stop());

  const same = (a: string[], b: string[]) => [...a].sort().join('|') === [...b].sort().join('|');
  check('volunteer', 'live: team + public, not medical', same(got.vol!, ['API check team', 'API check public']), got.vol);
  check('fan', 'live: public only', same(got.fan!, ['API check public']), got.fan);
  check('volunteer', 'live with publicOnly', same(got.fanPublic!, ['API check public']), got.fanPublic);
  check('organizer', 'live: everything', same(got.org!, ['API check team', 'API check medical', 'API check public']), got.org);

  const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  await client.auth.signInWithPassword({ email: 'organizer@redirect.demo', password: 'echofields2026' });
  const del = await client.from('alerts').delete().like('title', 'API check%').select('id');
  check('organizer', 'cleanup', del.data?.length === 3, del.data?.length ?? del.error?.message);
}

async function lineup() {
  const org = await as('organizer@redirect.demo');
  const lead = await as('lead@redirect.demo');
  const fan = await as(null);
  const mock = await mockAs('organizer@redirect.demo');

  const artists = await fan.lineup.listArtists(EVENT);
  check('fan', 'artists like the mock', ids(artists) === ids(await mock.lineup.listArtists(EVENT)), artists.length);
  const links = (list: typeof artists) => list.map((a) => `${a.id}:${a.spotify_url}:${a.youtube_url}`).sort().join();
  check('fan', 'spotify / youtube links like the mock', links(artists) === links(await mock.lineup.listArtists(EVENT)) && artists.every((a) => !a.spotify_url && !a.youtube_url));
  const perfs = await fan.lineup.listPerformances(EVENT);
  const mockPerfs = await mock.lineup.listPerformances(EVENT);
  check('fan', 'performances like the mock', ids(perfs) === ids(mockPerfs), perfs.length);
  check('fan', 'sorted by start', perfs.every((p, i) => i === 0 || perfs[i - 1]!.starts_at <= p.starts_at));
  // Mock times are relative to when the mocks load, seed times to when the seed ran, so compare with the clock.
  const t = Date.now();
  const wrong = perfs.filter((x) => {
    const end = new Date(x.ends_at).getTime() + x.delay_min * 60000;
    const start = new Date(x.starts_at).getTime() + x.delay_min * 60000;
    const expected = end <= t ? 'done' : start <= t ? 'live' : x.delay_min > 0 ? 'delayed' : 'scheduled';
    return x.status !== expected;
  });
  check('fan', 'statuses follow the clock', wrong.length === 0, wrong.map((x) => `${x.id}:${x.status}`));
  check('fan', 'something is live or done', perfs.some((x) => x.status !== 'scheduled'));
  const day = perfs[0] ? new Date(perfs[0].starts_at) : new Date();
  const dayKeyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = await fan.lineup.listPerformances(EVENT, { day: dayKeyOf(day) });
  check('fan', 'day filter', today.length > 0 && today.length <= perfs.length && ids(today) === ids(await mock.lineup.listPerformances(EVENT, { day: dayKeyOf(day) })));

  const p = perfs.find((x) => x.status === 'scheduled') ?? perfs[0]!;
  check('fan', 'no favorites yet', (await fan.lineup.listFavorites(EVENT)).length === 0);
  check('fan', 'adds a favorite', (await fan.lineup.toggleFavorite(p.id)) === true);
  check('fan', 'lists it', (await fan.lineup.listFavorites(EVENT)).map((f) => f.performance_id).join() === p.id);
  check('fan', 'removes it', (await fan.lineup.toggleFavorite(p.id)) === false && (await fan.lineup.listFavorites(EVENT)).length === 0);
  check('fan', 'unknown performance', (await errorCode(fan.lineup.toggleFavorite('00000000-0000-4000-800a-000000000999'))) === 'not_found');

  const received: string[] = [];
  const stop = fan.lineup.subscribeToPerformances(EVENT, (x) => received.push(`${x.id}:${x.status}:${x.delay_min}`));
  // A second screen on the same table must get its own channel (used to throw "after subscribe()").
  const received2: string[] = [];
  let stop2: () => void = () => {};
  await new Promise((r) => setTimeout(r, 1500));
  try {
    stop2 = fan.lineup.subscribeToPerformances(EVENT, (x) => received2.push(`${x.id}:${x.delay_min}`));
    check('fan', 'second subscriber on same table', true);
  } catch (e) {
    check('fan', 'second subscriber on same table', false, e);
  }
  await new Promise((r) => setTimeout(r, 6000));
  check('lead', 'cannot change status', (await errorCode(lead.lineup.updatePerformanceStatus(p.id, { status: 'live' }))) === 'forbidden');
  const delayed = await org.lineup.updatePerformanceStatus(p.id, { status: 'delayed', delay_min: 15 });
  check('organizer', 'delays a set', delayed.delay_min === 15 && ['delayed', 'live'].includes(delayed.status), delayed.status);
  const keep = await org.lineup.updatePerformanceStatus(p.id, { status: 'delayed' });
  check('organizer', 'delayed keeps the delay', keep.delay_min === 15);
  check('organizer', 'invalid input', (await errorCode(org.lineup.updatePerformanceStatus(p.id, { status: 'delayed', delay_min: -1 }))) === 'invalid_input');
  // Put it back as it was in the seed.
  const back = await org.lineup.updatePerformanceStatus(p.id, { status: p.status === 'delayed' ? 'scheduled' : p.status, delay_min: p.delay_min });
  check('organizer', 'restored', back.delay_min === p.delay_min && back.status === p.status, back);
  await new Promise((r) => setTimeout(r, 2500));
  stop();
  stop2();
  check('fan', 'live updates', received.some((r) => r.endsWith(':15')), received);
  check('fan', 'live updates on second subscriber', received2.some((r) => r.endsWith(':15')), received2);

  const mapUrl = await fan.events.getVenueMapUrl(await fan.events.getEvent('echo-fields-2026'));
  const mapRes = mapUrl ? await fetch(mapUrl) : null;
  check('fan', 'venue map image is served', mapRes?.ok === true && mapRes.headers.get('content-type') === 'image/png', mapUrl);
}

async function transport() {
  const org = await as('organizer@redirect.demo');
  const lead = await as('lead@redirect.demo');
  const fan = await as(null);
  const mock = await mockAs('organizer@redirect.demo');

  const lines = await fan.transport.listLines(EVENT);
  check('fan', 'shuttle lines like the mock', lines.length === 3 && ids(lines) === ids(await mock.transport.listLines(EVENT)) && lines.every((l) => l.stops.length >= 2));
  const deps = await fan.transport.listDepartures(EVENT);
  check('fan', 'departures like the mock', deps.length > 0 && ids(deps) === ids(await mock.transport.listDepartures(EVENT)), deps.length);
  check('fan', 'sorted by time', deps.every((d, i) => i === 0 || deps[i - 1]!.scheduled_at <= d.scheduled_at));
  check('fan', 'one delayed bus', deps.filter((d) => d.status === 'delayed').length === 1);

  const d = deps.find((x) => x.status === 'on_time' && Date.parse(x.scheduled_at) > Date.now())!;
  const received: string[] = [];
  const stop = fan.transport.subscribeToDepartures(EVENT, (x) => received.push(`${x.id}:${x.status}:${x.delay_min}`));
  await new Promise((r) => setTimeout(r, 6000));
  check('fan', 'cannot update', (await errorCode(fan.transport.updateDeparture(d.id, { delay_min: 5 }))) === 'forbidden');
  check('lead', 'cannot update', (await errorCode(lead.transport.updateDeparture(d.id, { delay_min: 5 }))) === 'forbidden');
  check('organizer', 'empty update', (await errorCode(org.transport.updateDeparture(d.id, {}))) === 'invalid_input');
  const late = await org.transport.updateDeparture(d.id, { delay_min: 5 });
  check('organizer', 'delay sets delayed', late.status === 'delayed' && late.delay_min === 5);
  const cancelled = await org.transport.updateDeparture(d.id, { status: 'cancelled' });
  check('organizer', 'cancel keeps the delay', cancelled.status === 'cancelled' && cancelled.delay_min === 5);
  const back = await org.transport.updateDeparture(d.id, { status: 'on_time' });
  check('organizer', 'on time clears the delay', back.status === 'on_time' && back.delay_min === 0);
  await new Promise((r) => setTimeout(r, 2500));
  stop();
  check('fan', 'live departures', received.includes(`${d.id}:delayed:5`) && received.includes(`${d.id}:on_time:0`), received);

  // Mock rules match the real ones.
  const mockOrg = mock.transport;
  const md = (await mockOrg.listDepartures(EVENT)).find((x) => x.id === d.id)!;
  const m1 = await mockOrg.updateDeparture(md.id, { delay_min: 5 });
  const m2 = await mockOrg.updateDeparture(md.id, { status: 'cancelled' });
  const m3 = await mockOrg.updateDeparture(md.id, { status: 'on_time' });
  check('mock', 'same update rules', `${m1.status}${m1.delay_min}${m2.status}${m2.delay_min}${m3.status}${m3.delay_min}` === 'delayed5cancelled5on_time0');
}

async function activations() {
  const org = await as('organizer@redirect.demo');
  const staff = await as('staff@redirect.demo');
  const fan = await as(null);
  const mock = await mockAs('organizer@redirect.demo');
  const list = await fan.activations.listActivations(EVENT);
  check('fan', 'activations like the mock', list.length > 0 && ids(list) === ids(await mock.activations.listActivations(EVENT)), list.length);
  check('fan', 'sorted by start', list.every((a, i) => i === 0 || list[i - 1]!.starts_at <= a.starts_at));
  const a = list[0]!;
  const other = a.queue_level === 'high' ? 'low' : 'high';
  const received: string[] = [];
  const stop = fan.activations.subscribeToActivations(EVENT, (x) => received.push(`${x.id}:${x.queue_level}`));
  await new Promise((r) => setTimeout(r, 6000));
  check('fan', 'cannot update the queue', (await errorCode(fan.activations.updateQueueLevel(a.id, other))) === 'forbidden');
  check('staff', 'unknown level', (await errorCode(staff.activations.updateQueueLevel(a.id, 'huge' as never))) === 'invalid_input');
  const updated = await staff.activations.updateQueueLevel(a.id, other);
  check('staff', 'updates the queue', updated.queue_level === other && updated.title === a.title);
  // The trigger from 0011: crew may change queue_level only.
  const raw = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  await raw.auth.signInWithPassword({ email: 'staff@redirect.demo', password: 'echofields2026' });
  const { error: titleError } = await raw.from('activations').update({ title: 'Hacked' }).eq('id', a.id);
  check('staff', 'cannot change the title', titleError?.code === '42501', titleError?.code);
  const back = await org.activations.updateQueueLevel(a.id, a.queue_level);
  check('organizer', 'restored', back.queue_level === a.queue_level);
  check('organizer', 'unknown activation', (await errorCode(org.activations.updateQueueLevel('00000000-0000-4000-800b-000000000999', 'low'))) === 'forbidden');
  await new Promise((r) => setTimeout(r, 2500));
  stop();
  check('fan', 'live queue updates', received.includes(`${a.id}:${other}`) && received.includes(`${a.id}:${a.queue_level}`), received);
}
async function offers() {
  const act = (n: number) => `00000000-0000-4000-8012-${String(n).padStart(12, '0')}`;
  const off = (n: number) => `00000000-0000-4000-8021-${String(n).padStart(12, '0')}`;
  const fan = await as(null);
  const seller = await as('seller@redirect.demo');
  const lead = await as('lead@redirect.demo');
  const org = await as('organizer@redirect.demo');
  const mockFan = createRedirectApi({ mock: true });
  await mockFan.auth.signInAnonymously();
  const list = await fan.offers.listOffers(EVENT);
  check('fan', 'offers like the mock (active, not over)', list.length > 0 && ids(list) === ids(await mockFan.offers.listOffers(EVENT)) && !list.some((o) => o.id === off(6)), list.length);
  check('fan', 'sorted by start, with stand, no claim yet', list.every((o, i) => (i === 0 || list[i - 1]!.starts_at <= o.starts_at) && !!o.activation.brand && o.my_claim === null));
  const mockSeller = await mockAs('seller@redirect.demo');
  const mine = await seller.offers.listMyOffers(EVENT);
  check('seller', 'my offers like the mock (incl. inactive)', ids(mine) === ids(await mockSeller.offers.listMyOffers(EVENT)) && mine.some((o) => !o.is_active), ids(mine));
  check('organizer', 'all offers', (await org.offers.listMyOffers(EVENT)).length === 6);
  check('fan', 'no seller list', (await errorCode(fan.offers.listMyOffers(EVENT))) === 'forbidden');
  check('lead', 'no seller list', (await errorCode(lead.offers.listMyOffers(EVENT))) === 'forbidden');

  const fanHeard: string[] = [];
  const sellerHeard: string[] = [];
  const stopFan = fan.offers.subscribeToOffers(EVENT, (c) => fanHeard.push(`${c.table}:${c.id}`));
  const stopSeller = seller.offers.subscribeToOffers(EVENT, (c) => sellerHeard.push(`${c.table}:${c.id}`));
  await new Promise((r) => setTimeout(r, 6000));

  // Fan activates a coupon.
  const claim = await fan.offers.activateOffer(off(1));
  check('fan', 'activates (6-char code)', /^[A-Z0-9]{6}$/.test(claim.code) && claim.redeemed_at === null, claim.code);
  check('fan', 'activating again = same claim', (await fan.offers.activateOffer(off(1))).id === claim.id);
  check('fan', 'not started yet', (await errorCode(fan.offers.activateOffer(off(5)))) === 'invalid_input');
  check('fan', 'inactive offer', (await errorCode(fan.offers.activateOffer(off(6)))) === 'not_found');
  check('fan', 'sees my claim on the card', (await fan.offers.listOffers(EVENT)).find((o) => o.id === off(1))?.my_claim?.code === claim.code);
  const myClaims = await fan.offers.listMyClaims(EVENT);
  check('fan', 'my coupons', myClaims.length === 1 && myClaims[0]!.offer.id === off(1) && myClaims[0]!.activation.brand === 'Fizzwave');
  check('fan', 'cannot redeem', (await errorCode(fan.offers.redeemByCode(EVENT, claim.code))) === 'forbidden');
  check('fan', 'cannot create offers', (await errorCode(fan.offers.upsertOffer({ ...mine[0]!, id: undefined, title: 'Fan' }))) === 'forbidden');
  check('fan', 'cannot delete offers', (await errorCode(fan.offers.deleteOffer(off(1)))) === 'forbidden');
  const stats = await seller.offers.listOfferStats(EVENT);
  const s1 = stats.find((s) => s.offer.id === off(1));
  check('seller', 'stats (seed 2 + new claim)', s1?.claimed === 3 && s1.redeemed === 1, s1);

  // Seller redeems.
  check('lead', 'cannot redeem (not the stand)', (await errorCode(lead.offers.redeemByCode(EVENT, claim.code))) === 'forbidden');
  const redeemed = await seller.offers.redeemByCode(EVENT, ` ${claim.code.toLowerCase()} `);
  check('seller', 'redeems (trimmed, any case)', redeemed.claim.id === claim.id && !!redeemed.claim.redeemed_at && redeemed.offer.id === off(1));
  check('seller', 'already used', (await errorCode(seller.offers.redeemByCode(EVENT, claim.code))) === 'invalid_input');
  check('seller', 'unknown code', (await errorCode(seller.offers.redeemByCode(EVENT, 'ZZZZZ9'))) === 'not_found');
  check('seller', 'malformed code', (await errorCode(seller.offers.redeemByCode(EVENT, 'ab'))) === 'invalid_input');
  check('seller', "another stand's coupon", (await errorCode(seller.offers.redeemByCode(EVENT, 'SL9XWR'))) === 'forbidden');
  check('fan', 'sees it used', (await fan.offers.listMyClaims(EVENT))[0]?.redeemed_at !== null);

  // Seller manages offers of own stands only.
  const now = Date.now();
  const input = { event_id: EVENT, activation_id: act(3), title: 'API check offer', value_label: '-10%', starts_at: new Date(now - 60000).toISOString(), ends_at: new Date(now + 3600000).toISOString() };
  const created = await seller.offers.upsertOffer(input);
  check('seller', 'creates an offer', created.event_id === EVENT && created.is_active && created.max_claims === null && created.description === null);
  const edited = await seller.offers.upsertOffer({ ...input, id: created.id, title: 'API check offer 2', max_claims: 5 });
  check('seller', 'updates it', edited.id === created.id && edited.title === 'API check offer 2' && edited.max_claims === 5);
  check('seller', "cannot use another stand", (await errorCode(seller.offers.upsertOffer({ ...input, activation_id: act(1) }))) === 'forbidden');
  check('seller', 'cannot move it to another stand', (await errorCode(seller.offers.upsertOffer({ ...input, id: created.id, activation_id: act(1) }))) === 'forbidden');
  check('seller', "cannot edit another stand's offer", (await errorCode(seller.offers.upsertOffer({ ...input, id: off(3), activation_id: act(1) }))) === 'forbidden');
  check('seller', 'ends before it starts', (await errorCode(seller.offers.upsertOffer({ ...input, ends_at: input.starts_at, starts_at: input.ends_at }))) === 'invalid_input');
  check('fan', 'sees the new offer', (await fan.offers.listOffers(EVENT)).some((o) => o.id === created.id));
  check('seller', "cannot delete another stand's offer", (await errorCode(seller.offers.deleteOffer(off(3)))) === 'forbidden');
  check('seller', 'unknown offer', (await errorCode(seller.offers.deleteOffer('00000000-0000-4000-8021-000000000999'))) === 'not_found');
  await seller.offers.deleteOffer(created.id);
  check('seller', 'deletes it', !(await seller.offers.listMyOffers(EVENT)).some((o) => o.id === created.id));

  // Queue: a seller reports only their own stands.
  const stand = (await seller.activations.listActivations(EVENT)).find((a) => a.id === act(3))!;
  const q = await seller.activations.updateQueueLevel(act(3), stand.queue_level === 'high' ? 'low' : 'high');
  await seller.activations.updateQueueLevel(act(3), stand.queue_level);
  check('seller', 'updates own queue', q.seller_id !== null && q.queue_level !== stand.queue_level);
  check('seller', "cannot update another stand's queue", (await errorCode(seller.activations.updateQueueLevel(act(1), 'high'))) === 'forbidden');

  await new Promise((r) => setTimeout(r, 2500));
  stopFan();
  stopSeller();
  check('fan', 'live: own claim (activated + redeemed)', fanHeard.filter((x) => x === `offer_claims:${claim.id}`).length >= 2, fanHeard);
  check('seller', 'live: offers and claims', sellerHeard.includes(`offers:${created.id}`) && sellerHeard.includes(`offer_claims:${claim.id}`), sellerHeard);

  // Put the data back as seeded.
  const raw = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  await raw.auth.signInWithPassword({ email: 'organizer@redirect.demo', password: 'echofields2026' });
  const del = await raw.from('offer_claims').delete().eq('id', claim.id).select('id');
  check('organizer', 'cleanup claim', del.data?.length === 1, del.error?.message);
}
async function info() {
  const vol = await as('volunteer@redirect.demo');
  const fan = await as(null);
  const mock = await mockAs('volunteer@redirect.demo');
  const order = (items: { id: string }[]) => items.map((i) => i.id).join();
  for (const audience of ['public', 'crew'] as const) {
    const pages = await vol.info.listInfoPages(EVENT, audience);
    check('volunteer', `${audience} pages like the mock (same order)`, pages.length > 0 && order(pages) === order(await mock.info.listInfoPages(EVENT, audience)) && pages.every((p) => p.audience === audience && p.body_md), pages.length);
    const contacts = await vol.info.listContacts(EVENT, audience);
    check('volunteer', `${audience} contacts like the mock (same order)`, contacts.length > 0 && order(contacts) === order(await mock.info.listContacts(EVENT, audience)), contacts.length);
  }
  check('fan', 'public pages', (await fan.info.listInfoPages(EVENT, 'public')).length > 0);
  check('fan', 'public contacts', (await fan.info.listContacts(EVENT, 'public')).length > 0);
  check('fan', 'no crew pages', (await errorCode(fan.info.listInfoPages(EVENT, 'crew'))) === 'forbidden');
  check('fan', 'no crew contacts', (await errorCode(fan.info.listContacts(EVENT, 'crew'))) === 'forbidden');
}
async function admin() {
  const ENTRANCE = '00000000-0000-4000-8003-000000000001';
  const org = await as('organizer@redirect.demo');
  const lead = await as('lead@redirect.demo');
  const vol = await as('volunteer@redirect.demo');
  const fan = await as(null);
  const mock = (await mockAs('organizer@redirect.demo')).admin;
  const a = org.admin;
  // Every list matches the mock (the seed comes from the mocks).
  const keysOf = (items: object[], key: (x: any) => string) => items.map(key).sort().join();
  const byId = (x: { id: string }) => x.id;
  const tables = ['teams', 'shifts', 'tasks', 'artists', 'performances', 'activations', 'infoPages', 'contacts', 'cleanupZones', 'cleanupAssignments'] as const;
  for (const t of tables) {
    const real = await a[t].list(EVENT);
    const expected = await mock[t].list(EVENT);
    check('organizer', `admin.${t}.list like the mock`, real.length > 0 && keysOf(real, byId) === keysOf(expected, byId), `${real.length}/${expected.length}`);
  }
  const setupZones = await a.cleanupZones.list(EVENT, 'setup');
  check('organizer', 'admin.cleanupZones.list(setup) like the mock', setupZones.length === 4 && keysOf(setupZones, byId) === keysOf(await mock.cleanupZones.list(EVENT, 'setup'), byId));
  const codes = await a.inviteCodes.list(EVENT);
  check('organizer', 'admin.inviteCodes.list like the mock', codes.length > 0 && keysOf(codes, (c) => c.code) === keysOf(await mock.inviteCodes.list(EVENT), (c) => c.code));
  const asg = await a.assignments.list(EVENT);
  const asgKey = (x: { shift_id: string; user_id: string }) => `${x.shift_id}:${x.user_id}`;
  check('organizer', 'admin.assignments.list like the mock', asg.length > 0 && keysOf(asg, asgKey) === keysOf(await mock.assignments.list(EVENT), asgKey));
  check('organizer', 'cleanup assignments have photo urls', (await a.cleanupAssignments.list(EVENT)).every((x) => !x.after_photo_path || !!x.after_photo_url));
  // Only organizers.
  check('lead', 'cannot list teams', (await errorCode(lead.admin.teams.list(EVENT))) === 'forbidden');
  check('fan', 'cannot list invite codes', (await errorCode(fan.admin.inviteCodes.list(EVENT))) === 'forbidden');
  const shift = (await a.shifts.list(EVENT))[0]!;
  check('lead', 'cannot create a shift here', (await errorCode(lead.admin.shifts.upsert({ ...shift, id: undefined, title: 'Lead test' }))) === 'forbidden');
  // Members: organizer and lead.
  const members = await lead.admin.listMembers(EVENT);
  check('lead', 'lists members like the mock', members.length > 0 && keysOf(members, (m) => m.membership.user_id) === keysOf(await mock.listMembers(EVENT), (m) => m.membership.user_id) && members.every((m) => m.profile.display_name));
  check('volunteer', 'cannot list members', (await errorCode(vol.admin.listMembers(EVENT))) === 'forbidden');
  // Create, update, remove.
  const team = await a.teams.upsert({ event_id: EVENT, name: 'Test team', lead_id: members[0]!.profile.id });
  check('organizer', 'creates a team', !!team.id && team.color === '#6A2BD9' && team.lead_id === members[0]!.profile.id);
  const renamed = await a.teams.upsert({ id: team.id, event_id: EVENT, name: 'Test team 2', color: '#000000' });
  check('organizer', 'updates it (missing lead = null, like the mock)', renamed.name === 'Test team 2' && renamed.lead_id === null);
  check('organizer', 'bad team for a shift', (await errorCode(a.shifts.upsert({ ...shift, id: undefined, team_id: '00000000-0000-4000-8003-000000000999' }))) === 'invalid_input');
  check('organizer', 'shift ends before it starts', (await errorCode(a.shifts.upsert({ ...shift, id: undefined, ends_at: shift.starts_at }))) === 'invalid_input');
  const newShift = await a.shifts.upsert({ ...shift, id: undefined, team_id: team.id, title: 'Test shift' });
  const vUser = members.find((m) => m.membership.role === 'volunteer')!.profile.id;
  const as1 = await a.assignments.upsert({ shift_id: newShift.id, user_id: vUser });
  const as2 = await a.assignments.upsert({ shift_id: newShift.id, user_id: vUser });
  check('organizer', 'assigns (twice = same row)', as1.checked_in_at === null && as2.user_id === vUser);
  const task = await a.tasks.upsert({ event_id: EVENT, team_id: team.id, assignee_id: vUser, title: 'Test task' });
  check('organizer', 'creates a task with defaults', task.status === 'todo' && task.priority === 'normal' && task.due_at === null);
  const generated = await a.inviteCodes.upsert({ event_id: EVENT, role: 'volunteer', team_id: team.id });
  check('organizer', 'generates an invite code', /^ECHO-[A-Z0-9]{4}$/.test(generated.code) && generated.used_count === 0, generated.code);
  const named = await a.inviteCodes.upsert({ code: 'test-code1', event_id: EVENT, role: 'staff', max_uses: 5 });
  const named2 = await a.inviteCodes.upsert({ code: 'TEST-CODE1', event_id: EVENT, role: 'staff', max_uses: 9 });
  check('organizer', 'named code: created, then updated', named.code === 'TEST-CODE1' && named2.max_uses === 9);
  const zone = (await a.cleanupZones.list(EVENT))[0]!;
  const ca = await a.cleanupAssignments.upsert({ cleanup_zone_id: zone.id, user_id: members.find((m) => m.membership.role === 'organizer')!.profile.id });
  check('organizer', 'assigns cleanup', ca.status === 'todo' && ca.before_photo_url === null);
  check('organizer', 'unknown update', (await errorCode(a.contacts.upsert({ id: '00000000-0000-4000-800c-000000000999', event_id: EVENT, name: 'X', role_label: 'Y', phone: '123', audience: 'public' }))) === 'not_found');
  await a.cleanupAssignments.remove(ca.id);
  await a.inviteCodes.remove(generated.code);
  await a.inviteCodes.remove(named.code);
  await a.tasks.remove(task.id);
  await a.assignments.remove({ shift_id: newShift.id, user_id: vUser });
  await a.shifts.remove(newShift.id);
  await a.teams.remove(team.id);
  await a.teams.remove(team.id); // already gone: no-op
  check('organizer', 'removed everything', !(await a.teams.list(EVENT)).some((t) => t.id === team.id) && !(await a.inviteCodes.list(EVENT)).some((c) => c.code === named.code || c.code === generated.code) && !(await a.tasks.list(EVENT)).some((t) => t.id === task.id));
  check('lead', 'cannot remove a team', (await errorCode(lead.admin.teams.remove(ENTRANCE))) === 'forbidden');
  // Phase.
  const event = await fan.events.getEvent('echo-fields-2026');
  const phases: string[] = [];
  const stop = fan.events.subscribeToPhase(EVENT, (p) => phases.push(p));
  await new Promise((r) => setTimeout(r, 6000));
  check('lead', 'cannot change the phase', (await errorCode(lead.admin.setEventPhase(EVENT, 'exit'))) === 'forbidden');
  check('organizer', 'unknown phase', (await errorCode(a.setEventPhase(EVENT, 'party' as never))) === 'invalid_input');
  check('organizer', 'sets the phase', (await a.setEventPhase(EVENT, 'exit')).phase === 'exit');
  check('organizer', 'puts it back', (await a.setEventPhase(EVENT, event.phase)).phase === event.phase);
  await new Promise((r) => setTimeout(r, 2500));
  stop();
  check('fan', 'sees the phase live', phases.includes('exit'), phases);
  // Overview.
  const overview = await a.getLiveOverview(EVENT);
  const expected = await mock.getLiveOverview(EVENT);
  // Seed alerts age out of the last hour as time passes since the reseed, so count those from the real list.
  const hourAgo = Date.now() - 60 * 60 * 1000;
  const lastHour = (await org.alerts.listAlerts(EVENT)).filter((x) => Date.parse(x.created_at) > hourAgo).length;
  check('organizer', 'live overview like the mock', JSON.stringify({ ...overview, alerts_last_hour: 0 }) === JSON.stringify({ ...expected, alerts_last_hour: 0 }), { overview, expected });
  check('organizer', 'alerts in the last hour', overview.alerts_last_hour === lastHour, `${overview.alerts_last_hour}/${lastHour}`);
  check('lead', 'no overview', (await errorCode(lead.admin.getLiveOverview(EVENT))) === 'forbidden');
}
async function exits() {
  const org = await as('organizer@redirect.demo');
  const fan = await as(null);
  const mock = await mockAs('organizer@redirect.demo');
  const list = await fan.exits.listExits(EVENT);
  const mockList = await mock.exits.listExits(EVENT);
  const gateKey = (items: { poi: { id: string }; gate: { is_open: boolean; queue_level: string; wait_min: number } }[]) =>
    items.map((e) => `${e.poi.id}:${e.gate.is_open}:${e.gate.queue_level}:${e.gate.wait_min}`).join();
  check('fan', 'exits like the mock (same order and status)', list.length > 0 && gateKey(list) === gateKey(mockList), list.length);
  check('fan', 'coordinates are numbers', list.every((e) => typeof e.poi.x === 'number'));
  const from = { x: 0.5, y: 0.5 };
  const ranked = await fan.exits.recommendExit(EVENT, from);
  check('fan', 'ranking like the mock', ranked.map((r) => r.poi.id).join() === (await mock.exits.recommendExit(EVENT, from)).map((r) => r.poi.id).join());
  check('fan', 'closed gates last', ranked.findIndex((r) => r.total_min === null) === -1 || ranked.slice(ranked.findIndex((r) => r.total_min === null)).every((r) => r.total_min === null));
  const stage = (await fan.map.listPois(EVENT)).find((p) => p.kind === 'stage')!;
  check('fan', 'from a poi like the mock', (await fan.exits.recommendExit(EVENT, { poiId: stage.id })).map((r) => r.poi.id).join() === (await mock.exits.recommendExit(EVENT, { poiId: stage.id })).map((r) => r.poi.id).join());
  check('fan', 'unknown starting poi', (await errorCode(fan.exits.recommendExit(EVENT, { poiId: '00000000-0000-4000-8005-000000000999' }))) === 'not_found');
  // Who may update which gate: same answer as the mock, for every demo account.
  const gate = list[0]!;
  const received: string[] = [];
  const stop = fan.exits.subscribeToExits(EVENT, (g) => received.push(`${g.poi_id}:${g.wait_min}`));
  await new Promise((r) => setTimeout(r, 6000));
  for (const email of ['lead@redirect.demo', 'staff@redirect.demo', 'volunteer@redirect.demo']) {
    const real = await as(email);
    const m = await mockAs(email);
    for (const e of list) {
      const got = await errorCode(real.exits.updateGateStatus(e.poi.id, {}));
      const expected = await errorCode(m.exits.updateGateStatus(e.poi.id, {}));
      if (got !== expected) check(email.split('@')[0]!, `update ${e.poi.name} like the mock`, false, `${got} vs ${expected}`);
    }
  }
  check('crew', 'gate permissions like the mock', true);
  check('fan', 'cannot update a gate', (await errorCode(fan.exits.updateGateStatus(gate.poi.id, { wait_min: 1 }))) === 'forbidden');
  check('organizer', 'invalid wait', (await errorCode(org.exits.updateGateStatus(gate.poi.id, { wait_min: 999 }))) === 'invalid_input');
  const changed = await org.exits.updateGateStatus(gate.poi.id, { wait_min: 42, queue_level: 'high' });
  const me = (await org.auth.getCurrentUser())!.id;
  check('organizer', 'updates a gate', changed.wait_min === 42 && changed.queue_level === 'high' && changed.is_open === gate.gate.is_open && changed.updated_by === me);
  const back = await org.exits.updateGateStatus(gate.poi.id, { wait_min: gate.gate.wait_min, queue_level: gate.gate.queue_level, is_open: gate.gate.is_open });
  check('organizer', 'restored', back.wait_min === gate.gate.wait_min && back.queue_level === gate.gate.queue_level);
  await new Promise((r) => setTimeout(r, 2500));
  stop();
  check('fan', 'live gate updates', received.includes(`${gate.poi.id}:42`) && received.includes(`${gate.poi.id}:${gate.gate.wait_min}`), received);
}
async function cleanup() {
  const org = await as('organizer@redirect.demo');
  const lead = await as('lead@redirect.demo');
  const vol = await as('volunteer@redirect.demo');
  const fan = await as(null);
  const mock = await mockAs('lead@redirect.demo');
  const raw = async (email: string) => {
    const c = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    await c.auth.signInWithPassword({ email, password: 'echofields2026' });
    return c;
  };
  const progress = await lead.cleanup.listCleanupProgress(EVENT);
  const expected = await mock.cleanup.listCleanupProgress(EVENT);
  const shape = (p: typeof progress) => p.zones.map((z) => `${z.cleanup_zone.id}:${z.cleanup_zone.status}:${z.zone.name}:${z.assignments.map((a) => a.id).join('+')}`).sort().join();
  check('lead', 'cleanup progress like the mock', shape(progress) === shape(expected) && progress.percent_done === expected.percent_done, progress.percent_done);
  check('lead', 'placeholder photos kept as URLs', progress.zones.flatMap((z) => z.assignments).some((a) => a.after_photo_url?.startsWith('https://placehold.co')));
  check('volunteer', 'sees only own assignments', (await vol.cleanup.listCleanupProgress(EVENT)).zones.flatMap((z) => z.assignments).length === 1);
  check('fan', 'no cleanup progress', (await errorCode(fan.cleanup.listCleanupProgress(EVENT))) === 'forbidden');
  check('fan', 'no cleanup assignment', (await fan.cleanup.getMyCleanupAssignment(EVENT)) === null);
  const mine = await vol.cleanup.getMyCleanupAssignment(EVENT);
  const mockMine = await (await mockAs('volunteer@redirect.demo')).cleanup.getMyCleanupAssignment(EVENT);
  check('volunteer', 'my assignment like the mock', !!mine && mine.assignment.id === mockMine?.assignment.id && mine.zone.name === mockMine.zone.name && mine.cleanup_zone.checklist.length === mockMine.cleanup_zone.checklist.length, mine?.zone.name);
  // Setup zones: same api with kind 'setup'.
  const setup = await lead.cleanup.listCleanupProgress(EVENT, 'setup');
  const mockSetup = await mock.cleanup.listCleanupProgress(EVENT, 'setup');
  check('lead', 'setup progress like the mock', setup.zones.length === 4 && shape(setup) === shape(mockSetup) && setup.percent_done === mockSetup.percent_done && setup.zones.every((z) => z.cleanup_zone.kind === 'setup'), setup.percent_done);
  check('lead', 'cleanup list has no setup zones', progress.zones.every((z) => z.cleanup_zone.kind === 'cleanup'));
  const mySetup = await vol.cleanup.getMyCleanupAssignment(EVENT, 'setup');
  const mockMySetup = await (await mockAs('volunteer@redirect.demo')).cleanup.getMyCleanupAssignment(EVENT, 'setup');
  check('volunteer', 'my setup zone like the mock', !!mySetup && mySetup.assignment.id === mockMySetup?.assignment.id && mySetup.assignment.id !== mine?.assignment.id && mySetup.cleanup_zone.checklist[0]?.id === 'barriers', mySetup?.zone.name);
  await mockAs('lead@redirect.demo'); // the mock store is shared: back to the lead
  if (!mine) return;
  const a = mine.assignment;
  const items = mine.cleanup_zone.checklist;
  const received: string[] = [];
  const stop = org.cleanup.subscribeToCleanup(EVENT, (c) => received.push(`${c.table}:${c.id}`));
  await new Promise((r) => setTimeout(r, 6000));
  check('lead', "cannot edit someone's checklist", (await errorCode(lead.cleanup.updateCleanupChecklist(a.id, {}))) === 'forbidden');
  const half = await vol.cleanup.updateCleanupChecklist(a.id, { [items[0]!.id]: true });
  check('volunteer', 'checks an item (starts the zone)', half.status === 'in_progress' && half.checklist_state[items[0]!.id] === true);
  check('volunteer', 'zone in progress (trigger)', (await lead.cleanup.listCleanupProgress(EVENT)).zones.find((z) => z.cleanup_zone.id === a.cleanup_zone_id)?.cleanup_zone.status === 'in_progress');
  check('volunteer', 'not done: checklist', (await errorCode(vol.cleanup.markAssignmentDone(a.id))) === 'invalid_input');
  await vol.cleanup.updateCleanupChecklist(a.id, Object.fromEntries(items.map((i) => [i.id, true])));
  check('volunteer', 'not done: no after photo', (await errorCode(vol.cleanup.markAssignmentDone(a.id))) === 'invalid_input');
  const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64'));
  const withPhoto = await vol.cleanup.uploadCleanupPhoto(a.id, 'after', new Blob([png], { type: 'image/png' }));
  const photoRes = withPhoto.after_photo_url ? await fetch(withPhoto.after_photo_url) : null;
  check('volunteer', 'after photo uploaded (signed URL works)', !!withPhoto.after_photo_path?.startsWith(EVENT) && photoRes?.status === 200, photoRes?.status);
  // The database guards (0014), straight through the table.
  const volRaw = await raw('volunteer@redirect.demo');
  const r1 = await volRaw.from('cleanup_assignments').update({ status: 'verified' }).eq('id', a.id);
  check('volunteer', 'cannot self-verify', r1.error?.code === '42501', r1.error?.code);
  const r2 = await volRaw.from('cleanup_assignments').update({ cleanup_zone_id: progress.zones[0]!.cleanup_zone.id }).eq('id', a.id);
  check('volunteer', 'cannot move to another zone', r2.error?.code === '42501', r2.error?.code);
  const r3 = await volRaw.from('cleanup_assignments').update({ status: 'done', checklist_state: {} }).eq('id', a.id);
  check('volunteer', 'cannot skip the checklist', r3.error?.code === '23514', r3.error?.code);
  const done = await vol.cleanup.markAssignmentDone(a.id);
  check('volunteer', 'marks it done', done.status === 'done' && !!done.done_at);
  const zoneAfter = (await lead.cleanup.listCleanupProgress(EVENT)).zones.find((z) => z.cleanup_zone.id === a.cleanup_zone_id)!;
  check('lead', 'zone done (only assignment there)', zoneAfter.cleanup_zone.status === 'done');
  check('volunteer', 'cannot verify', (await errorCode(vol.cleanup.verifyCleanupZone(a.cleanup_zone_id))) === 'forbidden');
  const leadRaw = await raw('lead@redirect.demo');
  const r4 = await leadRaw.from('cleanup_zones').update({ required_volunteers: 99 }).eq('id', a.cleanup_zone_id);
  check('lead', 'cannot edit the zone', r4.error?.code === '42501', r4.error?.code);
  const verified = await lead.cleanup.verifyCleanupZone(a.cleanup_zone_id);
  const leadId = (await lead.auth.getCurrentUser())!.id;
  check('lead', 'verifies the zone', verified.status === 'verified' && verified.verified_by === leadId);
  await new Promise((r) => setTimeout(r, 2500));
  stop();
  check('organizer', 'live cleanup changes', received.includes(`cleanup_assignments:${a.id}`) && received.includes(`cleanup_zones:${a.cleanup_zone_id}`), received.length);
  // Put everything back as in the seed.
  const orgRaw = await raw('organizer@redirect.demo');
  const resetA = await orgRaw.from('cleanup_assignments').update({ checklist_state: a.checklist_state, before_photo_path: a.before_photo_path, after_photo_path: a.after_photo_path, status: a.status, done_at: a.done_at }).eq('id', a.id).select('id');
  const resetZ = await orgRaw.from('cleanup_zones').update({ status: mine.cleanup_zone.status, verified_by: mine.cleanup_zone.verified_by }).eq('id', a.cleanup_zone_id).select('status');
  const delPhoto = await orgRaw.storage.from('cleanup-photos').remove([withPhoto.after_photo_path!]);
  check('organizer', 'cleanup restored', resetA.data?.length === 1 && resetZ.data?.[0]?.status === mine.cleanup_zone.status && delPhoto.data?.length === 1, resetA.error?.message ?? resetZ.error?.message ?? delPhoto.error?.message);
}
async function recap() {
  const org = await as('organizer@redirect.demo');
  const lead = await as('lead@redirect.demo');
  const fan = await as(null);
  const mock = await mockAs('organizer@redirect.demo');
  const raw = createClient(env.NEXT_PUBLIC_SUPABASE_URL!, env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  await raw.auth.signInWithPassword({ email: 'organizer@redirect.demo', password: 'echofields2026' });
  const published = await fan.recap.listPublishedRecaps(EVENT);
  check('fan', 'published recaps like the mock', published.length > 0 && ids(published) === ids(await mock.recap.listPublishedRecaps(EVENT)), published.length);
  const r = published[0]!;
  const full = await fan.recap.getPublishedRecap(EVENT, r.day);
  const mockFull = await mock.recap.getPublishedRecap(EVENT, (await mock.recap.listPublishedRecaps(EVENT))[0]!.day);
  const slideKey = (p: typeof full) => p?.slides.map((s) => `${s.moment.id}:${s.artist?.name ?? '-'}:${s.stage?.name ?? '-'}`).join();
  check('fan', 'slides like the mock (artist, stage)', !!full && full.slides.length > 0 && slideKey(full) === slideKey(mockFull), full?.slides.length);
  check('fan', 'slide photos are URLs', !!full?.slides.every((s) => /^https?:\/\//.test(s.moment.photo_url)));
  check('fan', 'no recap on another day', (await fan.recap.getPublishedRecap(EVENT, '2001-01-01')) === null);
  const stats = await fan.recap.getMyRecapStats(EVENT, r.day);
  const mockFan = createRedirectApi({ mock: true });
  await mockFan.auth.signInAnonymously();
  const mockStats = await mockFan.recap.getMyRecapStats(EVENT, (await mock.recap.listPublishedRecaps(EVENT))[0]!.day);
  await mock.auth.signIn('organizer@redirect.demo', 'x'); // the mock store is shared: back to the organizer
  check('fan', 'my stats like the mock', stats.favorites_total === 0 && stats.most_visited_stage === mockStats.most_visited_stage && stats.hours_at_festival >= 0, { stats, mockStats });
  // Organizer side.
  const recaps = await org.recap.listRecaps(EVENT);
  check('organizer', 'all recaps like the mock', ids(recaps) === ids(await mock.recap.listRecaps(EVENT)));
  const moments = await org.recap.listMoments(EVENT);
  check('organizer', 'moments like the mock (by sort)', moments.length > 0 && moments.map((m) => m.id).join() === (await mock.recap.listMoments(EVENT)).map((m) => m.id).join(), moments.length);
  check('fan', 'no moments list', (await errorCode(fan.recap.listMoments(EVENT))) === 'forbidden');
  check('lead', 'cannot edit a recap', (await errorCode(lead.recap.updateRecap(r.id, { title: 'x' }))) === 'forbidden');
  const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64'));
  const added = await org.recap.uploadMoment(EVENT, { taken_at: new Date().toISOString(), is_highlight: true, sort: 99, performance_id: full!.slides[0]!.moment.performance_id }, new Blob([png], { type: 'image/png' }));
  const photo = await fetch(added.photo_url);
  check('organizer', 'uploads a moment (public URL works)', added.photo_path.startsWith(EVENT) && photo.status === 200, photo.status);
  const edited = await org.recap.updateMoment(added.id, { caption: 'API check' });
  check('organizer', 'caption edit keeps highlight and sort', edited.caption === 'API check' && edited.is_highlight && edited.sort === 99);
  const withSlide = await org.recap.updateRecap(r.id, { slides: [...r.slides, { moment_id: added.id, ai_caption: 'API check' }] });
  check('organizer', 'adds a slide', withSlide.slides.length === r.slides.length + 1);
  check('fan', 'sees the new slide', (await fan.recap.getPublishedRecap(EVENT, r.day))?.slides.some((s) => s.moment.id === added.id) === true);
  await org.recap.deleteMoment(added.id);
  const after = (await org.recap.listRecaps(EVENT)).find((x) => x.id === r.id)!;
  const gone = await raw.storage.from('moments').list(EVENT, { search: added.photo_path.split('/')[1] });
  check('organizer', 'delete removes slide, row and file', after.slides.length === r.slides.length && !(await org.recap.listMoments(EVENT)).some((m) => m.id === added.id) && gone.data?.length === 0);
  const renamed = await org.recap.updateRecap(r.id, { title: 'API check title' });
  await org.recap.updateRecap(r.id, { title: r.title });
  check('organizer', 'edits the title (restored)', renamed.title === 'API check title');
  // Publishing a new draft (another day): needs slides, then notifies once.
  const { data: draft } = await raw.from('recaps').insert({ event_id: EVENT, day: '2001-01-02', title: 'API check draft' }).select('id').single();
  check('organizer', 'cannot publish without slides', (await errorCode(org.recap.publishRecap(draft!.id))) === 'invalid_input');
  check('fan', 'drafts are hidden', !(await fan.recap.listPublishedRecaps(EVENT)).some((x) => x.id === draft!.id));
  await org.recap.updateRecap(draft!.id, { slides: [r.slides[0]!] });
  const pub = await org.recap.publishRecap(draft!.id);
  check('organizer', 'publishes', pub.status === 'published' && !!pub.published_at);
  await new Promise((res) => setTimeout(res, 4000));
  const { data: pushed } = await raw.from('recaps').select('pushed_at').eq('id', draft!.id).single();
  check('organizer', 'fans notified (send-push ran)', !!pushed?.pushed_at);
  const del = await raw.from('recaps').delete().eq('id', draft!.id).select('id');
  check('organizer', 'cleanup', del.data?.length === 1);

  // createRecap: empty draft, idempotent on event + day, existing recap returned unchanged.
  const newDay = '2031-06-15';
  const created = await org.recap.createRecap(EVENT, newDay);
  check('organizer', 'creates an empty draft', created.day === newDay && created.status === 'draft' && created.slides.length === 0 && !!created.title, created);
  check('organizer', 'create again returns the same recap', (await org.recap.createRecap(EVENT, newDay)).id === created.id);
  const again = await org.recap.createRecap(EVENT, r.day);
  check('organizer', 'existing day returned unchanged', again.id === r.id && again.status === 'published' && again.slides.length === r.slides.length);
  check('organizer', 'bad day', (await errorCode(org.recap.createRecap(EVENT, '15/06/2031'))) === 'invalid_input');
  check('lead', 'cannot create a recap', (await errorCode(lead.recap.createRecap(EVENT, newDay))) === 'forbidden');
  check('fan', 'cannot see the new draft', !(await fan.recap.listPublishedRecaps(EVENT)).some((x) => x.id === created.id));
  const mockCreated = await mock.recap.createRecap(EVENT, newDay);
  check('mock', 'createRecap same shape', mockCreated.status === 'draft' && mockCreated.title === created.title && (await mock.recap.createRecap(EVENT, newDay)).id === mockCreated.id);
  const delNew = await raw.from('recaps').delete().eq('id', created.id).select('id');
  check('organizer', 'cleanup new draft', delNew.data?.length === 1);
}
async function main() {
  await recap();
  await cleanup();
  await exits();
  await admin();
  await info();
  await activations();
  await offers();
  await transport();
  await map();
  await crew();
  await incidents();
  await alerts();
  await lineup();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
