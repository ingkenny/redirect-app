// TEMP: replace every `fanApi` import with `import { api } from '../../../lib/api'` once Rares ships
// src/lib/api.ts. Until then the fan screens use the shared mock api (Robert's mocks, same contract).
import { createRedirectApi, EVENT_ID } from '@redirect/shared';

export const fanApi = createRedirectApi({ mock: true });

/** TEMP: replace with useSession().eventId. */
export const FAN_EVENT_ID = EVENT_ID;
