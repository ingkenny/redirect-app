import type { Activation, Unsubscribe } from '../types/domain';
import type { QueueLevel } from '../types/enums';
import { QUEUE_LEVELS } from '../types/enums';
import { delay, emit, listen, mockStore, type MockStore } from '../mocks/store';
import { RedirectApiError } from './errors';
import { findOrThrow, requireMockMember } from './helpers';

export interface ActivationsApi {
  /** Sorted by start time. */
  listActivations(eventId: string): Promise<Activation[]>;
  /** Crew at the activation and organizers. */
  updateQueueLevel(activationId: string, level: QueueLevel): Promise<Activation>;
  /** Queue level changes, live. */
  subscribeToActivations(eventId: string, callback: (activation: Activation) => void): Unsubscribe;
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
