import type { Contact, InfoPage } from '../types/domain';
import type { InfoAudience } from '../types/enums';
import { currentMembership, delay, mockStore, type MockStore } from '../mocks/store';
import type { SupabaseClient } from '@supabase/supabase-js';
import { RedirectApiError, toApiError } from './errors';

export interface InfoApi {
  /** Sorted by `sort`. 'crew' pages need a crew membership. */
  listInfoPages(eventId: string, audience: InfoAudience): Promise<InfoPage[]>;
  listContacts(eventId: string, audience: InfoAudience): Promise<Contact[]>;
}

const PAGE_COLUMNS = 'id, event_id, audience, title, body_md, sort';
const CONTACT_COLUMNS = 'id, event_id, name, role_label, phone, audience';
export function realInfo(client: SupabaseClient): InfoApi {
  // RLS would just hide crew rows from fans; throw like the mock so the app can tell.
  async function checkAudience(eventId: string, audience: InfoAudience) {
    if (audience !== 'crew') return;
    const { data, error } = await client.rpc('is_member', { p_event_id: eventId });
    if (error) throw toApiError(error, 'Could not check your role');
    if (data !== true) throw new RedirectApiError('This is only available to the crew.', 'forbidden');
  }
  return {
    async listInfoPages(eventId, audience) {
      await checkAudience(eventId, audience);
      const { data, error } = await client
        .from('info_pages')
        .select(PAGE_COLUMNS)
        .eq('event_id', eventId)
        .eq('audience', audience)
        .order('sort');
      if (error) throw toApiError(error, 'Could not load the info pages');
      return (data ?? []) as InfoPage[];
    },
    async listContacts(eventId, audience) {
      await checkAudience(eventId, audience);
      const { data, error } = await client
        .from('contacts')
        .select(CONTACT_COLUMNS)
        .eq('event_id', eventId)
        .eq('audience', audience)
        .order('id');
      if (error) throw toApiError(error, 'Could not load the contacts');
      return (data ?? []) as Contact[];
    },
  };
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
