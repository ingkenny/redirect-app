import type { Contact, InfoPage } from '../types/domain';
import type { InfoAudience } from '../types/enums';
import { currentMembership, delay, mockStore, type MockStore } from '../mocks/store';
import { RedirectApiError } from './errors';

export interface InfoApi {
  /** Sorted by `sort`. 'crew' pages need a crew membership. */
  listInfoPages(eventId: string, audience: InfoAudience): Promise<InfoPage[]>;
  listContacts(eventId: string, audience: InfoAudience): Promise<Contact[]>;
}

export function mockInfo(store: MockStore = mockStore): InfoApi {
  function checkAudience(audience: InfoAudience) {
    if (audience === 'crew' && !currentMembership(store)) {
      throw new RedirectApiError('This is only available to the crew.', 'forbidden');
    }
  }

  return {
    async listInfoPages(eventId, audience) {
      await delay();
      checkAudience(audience);
      return store.infoPages
        .filter((p) => p.event_id === eventId && p.audience === audience)
        .sort((a, b) => a.sort - b.sort);
    },

    async listContacts(eventId, audience) {
      await delay();
      checkAudience(audience);
      return store.contacts.filter((c) => c.event_id === eventId && c.audience === audience);
    },
  };
}
