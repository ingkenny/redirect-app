// Push notifications through Expo Push. Each alert / recap is pushed once (pushed_at column).
//   POST { alert_id }: called by alerts.sendAlert. Author or organizer only.
//     Recipients: alert_push_tokens() in migration 0013 (same rules as the in-app feed).
//     Tap opens /critical-alert?id=... (critical crew alerts), /crew/alerts, or /fan/news (public).
//   POST { recap_id }: called by recap.publishRecap. Organizer only, published recaps only.
//     Recipients: everyone with a push token. Tap opens /fan/recap/<day>.
import { admin, callerId, roleIn } from '../_shared/admin-client.ts';
import { json, preflight } from '../_shared/cors.ts';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH = 100; // Expo accepts up to 100 messages per request.

interface Push {
  title: string;
  body: string;
  url: string;
  critical: boolean;
  data: Record<string, string>;
}

/** Sets pushed_at if it is still null; false means it was already pushed. */
async function claim(table: 'alerts' | 'recaps', id: string): Promise<boolean> {
  const { data } = await admin
    .from(table)
    .update({ pushed_at: new Date().toISOString() })
    .eq('id', id)
    .is('pushed_at', null)
    .select('id');
  return !!data?.length;
}

async function send(tokens: string[], push: Push) {
  const valid = [...new Set(tokens)].filter((t) => /^Expo(nent)?PushToken\[.+\]$/.test(t));
  const messages = valid.map((to) => ({
    to,
    title: push.title,
    body: push.body,
    sound: 'default',
    priority: push.critical ? 'high' : 'default',
    channelId: 'default',
    data: { url: push.url, ...push.data },
  }));
  let sent = 0;
  const errors: string[] = [];
  for (let i = 0; i < messages.length; i += BATCH) {
    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(messages.slice(i, i + BATCH)),
    });
    const body = await res.json().catch(() => null);
    for (const ticket of body?.data ?? []) {
      if (ticket.status === 'ok') sent++;
      else errors.push(ticket.details?.error ?? ticket.message ?? 'error');
    }
    if (!res.ok) errors.push(`Expo HTTP ${res.status}`);
  }
  return { sent, recipients: valid.length, errors: errors.slice(0, 5) };
}

async function pushAlert(alertId: string, userId: string): Promise<Response> {
  const { data: alert } = await admin
    .from('alerts')
    .select('id, event_id, author_id, title, body, priority, audience')
    .eq('id', alertId)
    .maybeSingle();
  if (!alert) return json({ error: 'Alert not found.' }, 404);
  if (alert.author_id !== userId && (await roleIn(alert.event_id, userId)) !== 'organizer') {
    return json({ error: "You don't have access to this." }, 403);
  }
  if (!(await claim('alerts', alert.id))) return json({ sent: 0, already_pushed: true });
  const { data: rows, error } = await admin.rpc('alert_push_tokens', { p_alert_id: alert.id });
  if (error) throw error;
  const critical = alert.priority === 'critical';
  const url = alert.audience?.is_public === true ? '/fan/news' : critical ? `/critical-alert?id=${alert.id}` : '/crew/alerts';
  const tokens = ((rows ?? []) as { push_token: string }[]).map((r) => r.push_token);
  return json(await send(tokens, { title: alert.title, body: alert.body, url, critical, data: { alert_id: alert.id, event_id: alert.event_id } }));
}

async function pushRecap(recapId: string, userId: string): Promise<Response> {
  const { data: recap } = await admin.from('recaps').select('id, event_id, day, title, status').eq('id', recapId).maybeSingle();
  if (!recap) return json({ error: 'Recap not found.' }, 404);
  if ((await roleIn(recap.event_id, userId)) !== 'organizer') return json({ error: "You don't have access to this." }, 403);
  if (recap.status !== 'published') return json({ error: 'Publish the recap first.' }, 400);
  if (!(await claim('recaps', recap.id))) return json({ sent: 0, already_pushed: true });
  const { data: rows, error } = await admin.from('profiles').select('push_token').not('push_token', 'is', null);
  if (error) throw error;
  return json(
    await send(
      (rows ?? []).map((r) => r.push_token as string),
      {
        title: 'Your About Last Night is ready',
        body: recap.title,
        url: `/fan/recap/${recap.day}`,
        critical: false,
        data: { recap_id: recap.id, event_id: recap.event_id, day: recap.day },
      },
    ),
  );
}

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  try {
    const userId = await callerId(req);
    if (!userId) return json({ error: 'Please sign in first.' }, 401);
    const { alert_id, recap_id } = await req.json().catch(() => ({}));
    if (typeof alert_id === 'string') return await pushAlert(alert_id, userId);
    if (typeof recap_id === 'string') return await pushRecap(recap_id, userId);
    return json({ error: 'alert_id or recap_id is required' }, 400);
  } catch (e) {
    console.error('send-push', e);
    return json({ error: e instanceof Error ? e.message : 'Push failed' }, 500);
  }
});
