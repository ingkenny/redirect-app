import type { Contact, InfoPage } from '../types/domain';
import { EVENT_ID, contactId, infoPageId } from './ids';

const event_id = EVENT_ID;

export const mockInfoPages: InfoPage[] = [
  {
    id: infoPageId(1), event_id, audience: 'public', sort: 1, title: 'Getting home',
    body_md:
      '**Train**: Exit A (North Road), then about 10 minutes on foot to Costinesti station.\n\n' +
      '**Night shuttles** to Constanta and the resorts leave from the Shuttle stop every 20 minutes until 04:00.\n\n' +
      '**Car park, taxis and drop-off**: Exit B (Car Park).\n\n' +
      '**Walking** into the village: Exit C (Beach Path), south along the beach, lit all night.',
  },
  {
    id: infoPageId(2), event_id, audience: 'public', sort: 2, title: 'Festival rules',
    body_md: 'No glass, no drones, no own alcohol. Re-entry is allowed with your wristband. Swimming is not allowed after sunset.',
  },
  {
    id: infoPageId(3), event_id, audience: 'public', sort: 3, title: 'FAQ',
    body_md:
      '**Can I pay by card?** Yes, everywhere.\n\n**Where can I charge my phone?** At the Info Point.\n\n' +
      '**Lost something?** Lost & found is at the Info Point.',
  },
  {
    id: infoPageId(4), event_id, audience: 'crew', sort: 1, title: 'Radio channels',
    body_md: 'Ch 1: Ops (everyone)\n\nCh 2: Entrance\n\nCh 3: Medical\n\nCh 4: Stage Crew\n\nCh 5: Info & Water',
  },
  {
    id: infoPageId(5), event_id, audience: 'crew', sort: 2, title: 'Emergency procedure',
    body_md:
      '1. Keep yourself safe.\n2. Call Medical on Ch 3 or the Medical HQ number.\n' +
      '3. Report the incident in the app with the location.\n4. Stay until a lead or medic arrives.',
  },
  {
    id: infoPageId(6), event_id, audience: 'crew', sort: 3, title: 'Crew rules',
    body_md: 'Check in when you reach your post. Wear your crew shirt. Breaks only after your lead confirms.',
  },
];

export const mockContacts: Contact[] = [
  { id: contactId(1), event_id, audience: 'crew', name: 'Ops HQ (Ana Popescu)', role_label: 'Organizer', phone: '+40700000001' },
  { id: contactId(2), event_id, audience: 'crew', name: 'Medical HQ (Dr. Irina Lupu)', role_label: 'Medical lead', phone: '+40700000009' },
  { id: contactId(3), event_id, audience: 'crew', name: 'Security HQ', role_label: 'Security', phone: '+40700000100' },
  { id: contactId(4), event_id, audience: 'public', name: 'Info Point', role_label: 'Help & lost and found', phone: '+40700000200' },
  { id: contactId(5), event_id, audience: 'public', name: 'Emergency', role_label: 'Police, ambulance, fire', phone: '112' },
];
