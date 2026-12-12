import type { SupabaseClient } from '@supabase/supabase-js';
import type { Alert, Unsubscribe } from '../types/domain';
import { mockAlertFeed } from '../mocks/alerts';
import { newMockId } from '../mocks/ids';
import { currentMembership, delay, emit, listen, mockStore, nowIso, type MockStore } from '../mocks/store';
import { alertInputSchema, type AlertInput } from '../schemas/alert';
import { matchesAudience } from '../utils/audience';
import { isNow } from '../utils/time';
import { RedirectApiError, toApiError } from './errors';
import { channelName, parseInput, requireMockRole, requireUserId } from './helpers';

export interface AlertsApi {
  /**
   * Alerts that target the signed-in person, newest first.
   * Festival-goers (or `publicOnly`) get public alerts only.
   */
  listAlerts(eventId: string, options?: { publicOnly?: boolean }): Promise<Alert[]>;
  /** Organizers (anything) and leads (only their own team). Also sends the push notification. */
  sendAlert(eventId: string, input: AlertInput): Promise<Alert>;
  /** New alerts that target the signed-in person. In mock mode a fake alert arrives every 60 s. */
  subscribeToAlerts(eventId: string, callback: (alert: Alert) => void, options?: { publicOnly?: boolean }): Unsubscribe;
}

const FEED_INTERVAL_MS = 60 * 1000;

const ALERT_COLUMNS = 'id, event_id, author_id, title, body, priority, audience, created_at';

// Who sees what is decided by RLS (alert_visible in 0002), for the list and for Realtime alike.
export function realAlerts(client: SupabaseClient): AlertsApi {
  return {
    async listAlerts(eventId, options) {
      let query = client.from('alerts').select(ALERT_COLUMNS).eq('event_id', eventId);
      if (options?.publicOnly) query = query.eq('audience->>is_public', 'true');
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw toApiError(error, 'Could not load the alerts');
      return (data ?? []) as Alert[];
    },

    async sendAlert(eventId, input) {
      const userId = await requireUserId(client);
      const data = parseInput(alertInputSchema, input);
      const { data: alert, error } = await client
        .from('alerts')
        .insert({ event_id: eventId, author_id: userId, ...data })
        .select(ALERT_COLUMNS)
        .single();
      if (error) {
        const apiError = toApiError(error, 'Could not send the alert');
        if (apiError.code === 'forbidden') {
          throw new RedirectApiError('Leads can only send alerts to their own team.', 'forbidden', error);
        }
        throw apiError;
      }
      // Push notifications; until the function is deployed this fails quietly.
      void client.functions.invoke('send-push', { body: { alert_id: alert.id } }).catch(() => {});
      return alert as Alert;
    },

    subscribeToAlerts(eventId, callback, options) {
      const channel = client
        .channel(channelName(`alerts:${eventId}:${options?.publicOnly ? 'public' : 'mine'}`))
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'alerts', filter: `event_id=eq.${eventId}` },
          (payload) => {
            const alert = payload.new as Alert;
            if (!options?.publicOnly || alert.audience?.is_public === true) callback(alert);
          },
        )
        .subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}

export function mockAlerts(store: MockStore = mockStore): AlertsApi {
  /** Zone of the signed-in person's current post, for zone-targeted alerts. */
  function myZoneId(): string | null {
    const me = currentMembership(store);
    if (!me) return null;
    const now = Date.now();
    const shift = store.shifts.find(
      (s) => isNow(s, now) && store.assignments.some((a) => a.shift_id === s.id && a.user_id === me.user_id),
    );
    return store.pois.find((p) => p.id === shift?.post_poi_id)?.zone_id ?? null;
  }

  function visible(alert: Alert, publicOnly?: boolean): boolean {
    if (publicOnly) return alert.audience.is_public === true;
    return matchesAudience(alert, currentMembership(store), myZoneId());
  }

  function startFeed(): () => void {
    let i = 0;
    const timer = setInterval(() => {
      const template = mockAlertFeed[i++ % mockAlertFeed.length]!;
      const alert: Alert = { ...template, id: newMockId(), event_id: store.event.id, author_id: null, created_at: nowIso() };
      store.alerts = [alert, ...store.alerts];
      emit(store, 'alerts', alert);
    }, FEED_INTERVAL_MS);
    return () => clearInterval(timer);
  }

  return {
    async listAlerts(eventId, options) {
      await delay();
      return store.alerts
        .filter((a) => a.event_id === eventId && visible(a, options?.publicOnly))
        .sort((a, b) => b.created_at.localeCompare(a.created_at));
    },

    async sendAlert(eventId, input) {
      await delay();
      const me = requireMockRole(store, ['organizer', 'lead']);
      const data = parseInput(alertInputSchema, input);
      if (me.role === 'lead') {
        const teams = data.audience.team_ids ?? [];
        if (data.audience.is_public || teams.length !== 1 || teams[0] !== me.team_id) {
          throw new RedirectApiError('Leads can only send alerts to their own team.', 'forbidden');
        }
      }
      const alert: Alert = {
        id: newMockId(),
        event_id: eventId,
        author_id: me.user_id,
        title: data.title,
        body: data.body,
        priority: data.priority,
        audience: data.audience,
        created_at: nowIso(),
      };
      store.alerts = [alert, ...store.alerts];
      emit(store, 'alerts', alert);
      return alert;
    },

    subscribeToAlerts(eventId, callback, options) {
      return listen(
        store,
        'alerts',
        (alert) => {
          if (alert.event_id === eventId && visible(alert, options?.publicOnly)) callback(alert);
        },
        startFeed,
      );
    },
  };
}
