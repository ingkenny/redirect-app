import type { Activation, Unsubscribe } from '../types/domain';
import type { QueueLevel } from '../types/enums';
import { QUEUE_LEVELS } from '../types/enums';
import { delay, emit, listen, mockStore, type MockStore } from '../mocks/store';
import type { SupabaseClient } from '@supabase/supabase-js';
import { RedirectApiError, toApiError } from './errors';
import { channelName, findOrThrow, requireMockMember, requireWritten } from './helpers';

export interface ActivationsApi {
  /** Sorted by start time. */
  listActivations(eventId: string): Promise<Activation[]>;
  /** Crew at the activation and organizers. */
  updateQueueLevel(activationId: string, level: QueueLevel): Promise<Activation>;
  /** Queue level changes, live. */
  subscribeToActivations(eventId: string, callback: (activation: Activation) => void): Unsubscribe;
}

const ACTIVATION_COLUMNS = 'id, event_id, brand, title, description, poi_id, starts_at, ends_at, queue_level, image_url, seller_id';
export function realActivations(client: SupabaseClient): ActivationsApi {
  return {
    async listActivations(eventId) {
      const { data, error } = await client
        .from('activations')
        .select(ACTIVATION_COLUMNS)
        .eq('event_id', eventId)
        .order('starts_at');
      if (error) throw toApiError(error, 'Could not load the activations');
      return (data ?? []) as Activation[];
    },
    // RLS: crew members of the event and organizers. Migration 0011 lets crew change queue_level only.
    async updateQueueLevel(activationId, level) {
      if (!QUEUE_LEVELS.includes(level)) throw new RedirectApiError('Unknown queue level.', 'invalid_input');
      const { data: rows, error } = await client
        .from('activations')
        .update({ queue_level: level })
        .eq('id', activationId)
        .select(ACTIVATION_COLUMNS);
      if (error) throw toApiError(error, 'Could not update the queue');
      return requireWritten(rows as Activation[] | null, 'Activation');
    },
    subscribeToActivations(eventId, callback) {
      const channel = client
        .channel(channelName(`activations:${eventId}`))
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'activations', filter: `event_id=eq.${eventId}` },
          (payload) => callback(payload.new as Activation),
        )
        .subscribe();
      return () => {
        void client.removeChannel(channel);
      };
    },
  };
}
export function mockActivations(store: MockStore = mockStore): ActivationsApi {
  return {
    async listActivations(eventId) {
      await delay();
      return store.activations
        .filter((a) => a.event_id === eventId)
        .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    },

    async updateQueueLevel(activationId, level) {
      await delay();
      requireMockMember(store);
      if (!QUEUE_LEVELS.includes(level)) throw new RedirectApiError('Unknown queue level.', 'invalid_input');
      const activation = findOrThrow(store.activations, (a) => a.id === activationId, 'Activation');
      const updated = { ...activation, queue_level: level };
      store.activations = store.activations.map((a) => (a.id === activationId ? updated : a));
      emit(store, 'activations', updated);
      return updated;
    },

    subscribeToActivations(eventId, callback) {
      return listen(store, 'activations', (a) => {
        if (a.event_id === eventId) callback(a);
      });
    },
  };
}
