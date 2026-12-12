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

async function main() {
  await map();
  console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
