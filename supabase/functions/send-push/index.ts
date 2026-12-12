// Push notification for a new alert, through Expo Push.
// Called by alerts.sendAlert right after the insert: POST { alert_id }.
// Only the author or an organizer may call it, and each alert is pushed once (alerts.pushed_at).
// Recipients: alert_push_tokens() in migration 0013 (same rules as the in-app feed).
// Tap opens data.url: /critical-alert?id=... for critical crew alerts, /crew/alerts or /fan/news otherwise.
import { admin, callerId, roleIn } from '../_shared/admin-client.ts';
import { json, preflight } from '../_shared/cors.ts';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH = 100; // Expo accepts up to 100 messages per request.

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  try {
    const userId = await callerId(req);
    if (!userId) return json({ error: 'Please sign in first.' }, 401);
    const { alert_id } = await req.json().catch(() => ({}));
    if (typeof alert_id !== 'string') return json({ error: 'alert_id is required' }, 400);

    const { data: alert } = await admin
      .from('alerts')
      .select('id, event_id, author_id, title, body, priority, audience')
      .eq('id', alert_id)
      .maybeSingle();
    if (!alert) return json({ error: 'Alert not found.' }, 404);
    if (alert.author_id !== userId && (await roleIn(alert.event_id, userId)) !== 'organizer') {
      return json({ error: "You don't have access to this." }, 403);
    }

    // Claim the alert: a second call finds pushed_at set and sends nothing.
    const { data: claimed } = await admin
      .from('alerts')
      .update({ pushed_at: new Date().toISOString() })
      .eq('id', alert.id)
      .is('pushed_at', null)
      .select('id');
    if (!claimed?.length) return json({ sent: 0, already_pushed: true });

    const { data: rows, error } = await admin.rpc('alert_push_tokens', { p_alert_id: alert.id });
    if (error) throw error;
    const tokens = ((rows ?? []) as { push_token: string }[])
      .map((r) => r.push_token)
      .filter((t) => /^Expo(nent)?PushToken\[.+\]$/.test(t));

    const isPublic = alert.audience?.is_public === true;
    const critical = alert.priority === 'critical';
    const url = isPublic ? '/fan/news' : critical ? `/critical-alert?id=${alert.id}` : '/crew/alerts';
    const messages = tokens.map((to) => ({
      to,
      title: alert.title,
      body: alert.body,
      sound: 'default',
      priority: critical ? 'high' : 'default',
      channelId: 'default',
      data: { url, alert_id: alert.id, event_id: alert.event_id },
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
    return json({ sent, recipients: tokens.length, errors: errors.slice(0, 5) });
  } catch (e) {
    console.error('send-push', e);
    return json({ error: e instanceof Error ? e.message : 'Push failed' }, 500);
  }
});
