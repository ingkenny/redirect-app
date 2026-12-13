# Redirect API contract (`@redirect/shared`)

Owner: Robert. Any signature change is announced in `#contract` and logged at the bottom of this file **before** merge.
The source of truth is the `interface` at the top of each `packages/shared/src/api/<namespace>.ts` (with doc comments).

## Setup

```ts
import { createRedirectApi } from '@redirect/shared';

const api = createRedirectApi({ client: supabase }); // real backend
const api = createRedirectApi({ mock: true });       // mock mode (EXPO_PUBLIC_USE_MOCKS / NEXT_PUBLIC_USE_MOCKS)
```

- Every function is async and throws only `RedirectApiError`. `message` is safe to show; `code` is
  `not_authenticated | not_found | forbidden | invalid_input | invalid_invite_code | network | not_implemented | unknown`.
- `subscribe*` functions are sync and return an `Unsubscribe`; call it in the effect cleanup.
- Inputs are validated with the zod schemas exported from the package (`incidentInputSchema`, `alertInputSchema`...);
  use the same schemas in your forms. Input types are `z.input<...>` (fields with defaults are optional).
- Types and enums come from `@redirect/shared`; never redefine them. Fields are snake_case like the database,
  times are ISO strings, map coordinates are relative (0..1), `day` is `'YYYY-MM-DD'` (use `dayKey()`).
- File uploads take an `UploadFile`: `{ uri, mimeType }` from expo-image-picker, or a `File`/`Blob` on the web.
- `*_url` fields on incidents, cleanup assignments and moments are computed by the api: show those, not `*_path`.

## Real backend status

| Namespace | Mock | Supabase |
| --- | --- | --- |
| `auth`, `events` | ✅ | ✅ (`auth.joinEvent` through the `join-event` Edge Function) |
| `map`, `crew`, `incidents`, `alerts`, `lineup`, `transport`, `activations`, `offers`, `info`, `admin`, `exits`, `cleanup`, `recap` | ✅ | ✅ (`ai_suggestion` arrives a few seconds after the report, through Realtime; alerts are pushed to phones that saved a push token) |
| `ai` | ✅ | ❌ throws `not_implemented` (Edge Functions in progress) |

Keep `USE_MOCKS=true` until a namespace is announced as live in `#contract`.

## Mock mode

- Event: `DEMO_EVENT_SLUG` (`'echo-fields-2026'`), seaside venue: Main / Sunrise / Palm stages, 3 exits, 4 brand activations.
  All times are relative to when the app started: night one is live now, night two starts in ~21 h.
- Demo accounts (any password in mock mode; `DEMO_PASSWORD` on the real backend), all in team Entrance:
  - `organizer@redirect.demo` – dashboard
  - `lead@redirect.demo` – Entrance lead, checked in at North Gate
  - `staff@redirect.demo` – posted at **Exit A**, checked in (exit-gate screen)
  - `volunteer@redirect.demo` – North Gate, **not checked in yet**, 2 tasks, cleanup zone Food Court, setup zone Brand Alley
  - `seller@redirect.demo` – Daria Enache, role `seller`, runs both Fizzwave stands (Chill Bar, Sunset Tasting) and their
    3 offers (one inactive). Not in `mockAccounts` (mobile crew picker); use `mockSellerAccount` / `allMockAccounts`.
- Festival-goers: `auth.signInAnonymously()`.
- Invite codes: `ECHO-LEAD`, `ECHO-STAFF`, `ECHO-VOL`, `ECHO-SELLER` (role seller, no team; the organizer then sets `activations.seller_id`).
- Offers: 6 coupons on 4 stands (5 active: one starts in 1 h; 1 inactive), 3 claims by crew users (2 redeemed).
- `setMockPhase('setup' | 'live' | 'exit' | 'cleanup' | 'ended')` switches the phase (same as `admin.setEventPhase`).
- Live behaviour: a fake alert every 60 s while someone is subscribed; exit queues drift every ~45 s;
  one zone's crowd level moves up or down every ~30 s; one upcoming shuttle gets a new delay every ~60 s;
  the AI triage fills a reported incident ~2.5 s later; the AI functions take ~1 s.
- Mutations persist in memory until the app reloads. Each app has its own memory: the dashboard and a phone
  do not see each other's changes in mock mode.
- Fixed ids (`POI_IDS`, `TEAM_IDS`, `SHIFT_IDS`, `ZONE_IDS`, `USER_IDS`) and `mockPois` / `mockZones` are exported
  for tests and placeholders; the same ids will be in the seed.

## Functions

### `api.auth`
| Function | Returns |
| --- | --- |
| `signIn(email, password)` | `AuthUser` |
| `signInAnonymously()` | `AuthUser` (`is_anonymous: true`) |
| `signOut()` | `void` |
| `getCurrentUser()` | `AuthUser \| null` |
| `onAuthStateChange(cb)` | `Unsubscribe` |
| `joinEvent(code)` | `Membership` (any signed-in user, guests too; code trimmed, any case; unknown or used-up → `invalid_invite_code`; already a member → existing membership unchanged) |
| `getMyMembership(eventId)` | `Membership \| null` (`null` = festival-goer) |
| `savePushToken(token \| null)` | `void` |

### `api.events`
| Function | Returns |
| --- | --- |
| `getEvent(slug)` | `Event` (with `phase`) |
| `getVenueMapUrl(event)` | `string \| null` |
| `subscribeToPhase(eventId, cb: (phase) => void)` | `Unsubscribe` |

### `api.map`
| Function | Returns |
| --- | --- |
| `listPois(eventId, { publicOnly? })` | `Poi[]` (fans always get public only) |
| `listZones(eventId)` | `Zone[]` |
| `upsertPoi(PoiInput)` / `deletePoi(id)` | `Poi` / `void` (organizer) |
| `upsertZone(ZoneInput)` / `deleteZone(id)` | `Zone` / `void` (organizer) |
| `listZoneCrowd(eventId)` | `ZoneCrowd[]` (`{ zone_id, level: QueueLevel, updated_at }`, one per zone, anyone) |
| `updateZoneCrowd(zoneId, { level })` | `ZoneCrowd` (organizer / lead) |
| `subscribeToZoneCrowd(eventId, cb: (ZoneCrowd) => void)` | `Unsubscribe` |

### `api.crew`
| Function | Returns |
| --- | --- |
| `getMyCurrentShift(eventId)` | `CurrentShift \| null` (now, else next) |
| `listMyTasks(eventId)` | `Task[]` |
| `updateTaskStatus(taskId, status)` | `Task` |
| `listTeamTasks(teamId)` | `Task[]` every task of the team, by `due_at` (lead of that team / organizer) |
| `reassignTask(taskId, assigneeId \| null)` | `Task` (lead: any task of their team / organizer) |
| `checkIn(shiftId, scannedPoiId?)` / `checkOut(shiftId)` | `ShiftAssignment` |
| `listTeamStatus(teamId)` | `TeamStatus` (lead / organizer) |
| `getMyShiftRecap(eventId)` | `ShiftRecap` |
| `subscribeToCheckIns(eventId, cb)` | `Unsubscribe` |

### `api.incidents`
| Function | Returns |
| --- | --- |
| `reportIncident(eventId, IncidentInput, photo?)` | `Incident` (`ai_suggestion` arrives later via subscribe) |
| `listIncidents(eventId, { status? })` | `Incident[]` newest first, filtered by role |
| `updateIncident(id, IncidentUpdate)` | `Incident` (lead / organizer) |
| `subscribeToIncidents(eventId, cb)` | `Unsubscribe` (inserts and updates) |

### `api.alerts`
| Function | Returns |
| --- | --- |
| `listAlerts(eventId, { publicOnly? })` | `Alert[]` targeting me, newest first |
| `sendAlert(eventId, AlertInput)` | `Alert` (organizer; lead only to own team) |
| `subscribeToAlerts(eventId, cb, { publicOnly? })` | `Unsubscribe` |

### `api.exits`
| Function | Returns |
| --- | --- |
| `listExits(eventId)` | `ExitWithStatus[]` |
| `updateGateStatus(poiId, { is_open?, queue_level?, wait_min? })` | `GateStatus` (staff posted there / organizer) |
| `recommendExit(eventId, { poiId } \| { x, y })` | `RankedExit[]` best first, closed last |
| `subscribeToExits(eventId, cb)` | `Unsubscribe` |

### `api.cleanup`
| Function | Returns |
| --- | --- |
| `getMyCleanupAssignment(eventId, kind = 'cleanup')` | `MyCleanupAssignment \| null` (`'setup'` during the setup phase) |
| `updateCleanupChecklist(assignmentId, state)` | `CleanupAssignment` |
| `uploadCleanupPhoto(assignmentId, 'before' \| 'after', file)` | `CleanupAssignment` |
| `markAssignmentDone(assignmentId)` | `CleanupAssignment` (checklist complete + after photo) |
| `verifyCleanupZone(cleanupZoneId)` | `CleanupZone` (lead / organizer) |
| `listCleanupProgress(eventId, kind = 'cleanup')` | `CleanupProgress` (zones of that kind only) |
| `subscribeToCleanup(eventId, cb: (CleanupChange) => void)` | `Unsubscribe` |

### `api.lineup`
| Function | Returns |
| --- | --- |
| `listArtists(eventId)` | `Artist[]` |
| `listPerformances(eventId, { day? })` | `Performance[]` by start time |
| `listFavorites(eventId)` / `toggleFavorite(performanceId)` | `Favorite[]` / `boolean` (new state) |
| `updatePerformanceStatus(id, { status, delay_min? })` | `Performance` (organizer) |
| `subscribeToPerformances(eventId, cb)` | `Unsubscribe` |

### `api.activations`
| Function | Returns |
| --- | --- |
| `listActivations(eventId)` | `Activation[]` |
| `updateQueueLevel(activationId, level)` | `Activation` (any crew member of the event, or organizer; a seller only for own stands) |
| `subscribeToActivations(eventId, cb)` | `Unsubscribe` |

### `api.offers`
Fans = any signed-in user (anonymous guests too). Seller = role `seller`, owner of the stand (`activations.seller_id`).
| Function | Returns |
| --- | --- |
| `listOffers(eventId)` | `OfferWithClaim[]` active, not over, by start; each with `activation` (stand: id, brand, title, poi_id) and `my_claim` (`null` = not activated) |
| `activateOffer(offerId)` | `OfferClaim` (6-char `code`; again = same claim; not started / over / no coupons left → `invalid_input`; inactive or unknown → `not_found`) |
| `listMyClaims(eventId)` | `MyOfferClaim[]` newest first ("My coupons": `redeemed_at` null = Activated, set = Used) |
| `listMyOffers(eventId)` | `Offer[]` of my stands, inactive too (seller; organizer: all) |
| `upsertOffer(OfferInput)` / `deleteOffer(id)` | `Offer` / `void` (seller: own stands only, else `forbidden`; organizer: all) |
| `redeemByCode(eventId, code)` | `RedeemedOffer` `{ claim, offer }` (seller of that stand / organizer; code trimmed, any case; unknown → `not_found`, other stand → `forbidden`, already used or malformed → `invalid_input`) |
| `listOfferStats(eventId)` | `OfferStats[]` `{ offer, claimed, redeemed }` (same offers as `listMyOffers`) |
| `subscribeToOffers(eventId, cb: (OfferChange) => void)` | `Unsubscribe` (`{ table: 'offers' \| 'offer_claims', id }`; fans hear only their own claims) |

### `api.recap`
| Function | Returns |
| --- | --- |
| `listPublishedRecaps(eventId)` | `Recap[]` newest day first |
| `getPublishedRecap(eventId, day)` | `PublishedRecap \| null` (slides with moment, performance, artist, stage) |
| `getMyRecapStats(eventId, day)` | `RecapStats` |
| `listRecaps(eventId)` | `Recap[]` incl. drafts (organizer) |
| `listMoments(eventId, { day? })` | `Moment[]` (organizer) |
| `uploadMoment(eventId, MomentInput, file)` / `updateMoment(id, patch)` / `deleteMoment(id)` | organizer |
| `createRecap(eventId, day)` | `Recap` (organizer; empty draft "About Last Night" for `YYYY-MM-DD`, idempotent: an existing recap for that day is returned unchanged) |
| `updateRecap(recapId, { title?, slides? })` | `Recap` (organizer) |
| `publishRecap(recapId)` | `Recap` (organizer, pushes to fans) |

### `api.transport`
| Function | Returns |
| --- | --- |
| `listLines(eventId)` | `ShuttleLine[]` (`stops` in driving order, festival first) |
| `listDepartures(eventId)` | `ShuttleDeparture[]` by `scheduled_at` (both directions; real time = `scheduled_at` + `delay_min`) |
| `updateDeparture(id, { delay_min?, status? })` | `ShuttleDeparture` (organizer). `delay_min` alone sets `delayed`/`on_time`; `on_time` alone clears the delay; `delayed`/`cancelled` alone keep it |
| `subscribeToDepartures(eventId, cb)` | `Unsubscribe` |

### `api.info`
| Function | Returns |
| --- | --- |
| `listInfoPages(eventId, 'crew' \| 'public')` | `InfoPage[]` |
| `listContacts(eventId, 'crew' \| 'public')` | `Contact[]` |

### `api.admin` (organizer)
CRUD objects with `list(eventId)`, `upsert(input)` (no id = create) and `remove(key)`:
`teams`, `shifts`, `assignments` (key `{ shift_id, user_id }`), `tasks`, `inviteCodes` (key = code, empty code = generated),
`artists`, `performances`, `activations` (with `seller_id`), `infoPages`, `contacts`, `cleanupZones`, `cleanupAssignments`.
`cleanupZones.list(eventId, kind = 'cleanup')` returns only that kind; `cleanupZones.upsert` takes `kind` (default `'cleanup'`).

| Function | Returns |
| --- | --- |
| `listMembers(eventId)` | `CrewMember[]` (organizer / lead) |
| `createAccounts(eventId, accounts: AccountInput[])` | `AccountResult[]` (organizer; max 200 per call) |
| `setEventPhase(eventId, phase)` | `Event` |
| `getLiveOverview(eventId)` | `LiveOverview` |

### `api.ai`
| Function | Returns |
| --- | --- |
| `askAssistant(eventId, messages, 'fan' \| 'crew')` | `ChatMessage` |
| `getShiftBriefing(shiftId)` | `ShiftBriefing` |
| `suggestCleanupPlan(eventId)` | `CleanupPlan` (also saved in `cleanup_zones.ai_plan`) |
| `generateRecapDraft(eventId, day)` | `Recap` (draft) |

## Utils

`isNow`, `overlaps`, `withDelay`, `formatTime`, `formatRange`, `dayKey`, `minutesUntil` ·
`matchesAudience(alert, membership, zoneId?)` · `toPixels`, `fromPixels`, `distance`, `nearestPoi`, `isPointInPolygon` ·
`walkMinutes`, `scoreExit`, `rankExits`, `WALK_MIN_PER_MAP_UNIT`.

## Changelog

| Date | Change |
| --- | --- |
| 2026-12-12 | v1: all enums and domain types; `auth` and `events` with mock + real implementations. Added `auth.getCurrentUser` and `auth.onAuthStateChange` (needed by `SessionProvider`). |
| 2026-12-12 | v2: every namespace with mocks (real ones throw `not_implemented`), zod schemas, utils. Differences from the team plan: `info.listInfoPages/listContacts` take `eventId` first; `updateGateStatus` input is snake_case (`is_open`, `queue_level`, `wait_min`); `recommendExit` returns the ranked list; admin CRUD is grouped per table (`admin.teams.list/upsert/remove`...). Added: `auth.savePushToken`, `crew.reassignTask`, `crew.subscribeToCheckIns`, `incidents.subscribeToIncidents`, `lineup.subscribeToPerformances`, `activations.subscribeToActivations`, `recap.listPublishedRecaps`, `recap.listRecaps`, `recap.updateRecap`, `admin.listMembers`. `ZoneKind` gained `activation` and `beach`; `*_url` fields on Incident, CleanupAssignment and Moment. |
| 2026-12-12 | `map` live on Supabase (no signature changes). A write the user may not do (RLS) throws `forbidden`. |
| 2026-12-12 | `crew` live on Supabase (no signature changes). `getMyCurrentShift` returns null for non-crew instead of throwing. `listTeamStatus.open_tasks` counts only tasks the caller can see (lead: own team's). |
| 2026-12-12 | `incidents` live on Supabase (no signature changes). Photos go to `incident-photos/<event_id>/...`; `photo_url` is a signed URL valid for 1 hour (reload the list to refresh). Leads also see incidents reported by their team members. `listIncidents` returns `[]` for non-crew instead of throwing. |
| 2026-12-12 | `alerts` live on Supabase with Realtime (no signature changes). The database decides who receives what (same rules as `matchesAudience`). There is no 60 s fake feed on the real backend. |
| 2026-12-12 | `lineup` live on Supabase (no signature changes). `status` follows the clock like in mock mode: 'done' set by hand always wins, 'live' set by hand lasts until the (delayed) end, otherwise the clock decides. Favorites work for anonymous fans too. |
| 2026-12-12 | Line-up data (mock + seed): 19 artists (6 headliners, 5 international, 8 Romanian; names invented since the later entry) and 19 sets on 4 stages over 2 nights, bios written by us, `image_url: null` (show initials or a placeholder). Night one: 3 sets done, two live, one set delayed 15 min. Performance ids are the same as before. No signature changes. |
| 2026-12-12 | Added zone crowd (for Maria): type `ZoneCrowd`, schema `zoneCrowdInputSchema`, `map.listZoneCrowd`, `map.updateZoneCrowd` (organizer / lead, so the dashboard can set it), `map.subscribeToZoneCrowd`. Mock + Supabase (table `zone_crowd`, migration 0009). |
| 2026-12-12 | Added `api.transport` (for Maria and Luca): types `ShuttleLine`, `ShuttleDeparture`, enum `DepartureStatus` (`on_time`, `delayed`, `cancelled`), schema `departureUpdateSchema`, ids `SHUTTLE_LINE_IDS`. Functions `listLines` (extra, so the app can show line names and colors), `listDepartures`, `updateDeparture`, `subscribeToDepartures`. Lines Gara Costinești (every 15 min), Constanța (20), Olimp (18), from 20 min ago to 2.5 h ahead, both ways; the next Constanța bus from the festival is 10 min late. Mock + Supabase (tables `shuttle_lines`, `shuttle_departures`, migration 0010). |
| 2026-12-12 | `activations` live on Supabase with Realtime (no signature changes). Any crew member of the event can set the queue level; fans get `forbidden`. Crew can change `queue_level` only, other columns are for the organizer (migration 0011). |
| 2026-12-12 | `Artist` gained `spotify_url` and `youtube_url` (official pages, `null` = use a search link). Now `null` for every artist (see the rule 9.1 entry). Also in `artistInputSchema` (must be URLs). Mock + Supabase (migration 0012). |
| 2026-12-12 | Added `crew.listTeamTasks(teamId)` (for Rareș): every task of the team, any assignee or none, sorted by `due_at` (no due time last). Lead of that team and organizers; others get `forbidden`. Mock + Supabase. |
| 2026-12-12 | `info` live on Supabase (no signature changes). Same order as the mock (pages by `sort`, contacts as listed). `'crew'` throws `forbidden` for non-crew, like the mock. |
| 2026-12-12 | `admin` live on Supabase (no signature changes). Like the mock: only organizers (leads too for `listMembers`), `upsert` replaces the whole row (optional fields left out become null), `remove` of a missing key does nothing, assigning someone twice returns the existing assignment, invite codes keep `used_count` on update. Broken references or duplicates throw `invalid_input`; updating an id that does not exist throws `not_found`. |
| 2026-12-12 | Edge Functions `triage-incident` and `send-push` deployed (no signature changes). AI is Google Gemini (`gemini-4-hydrogen`, free tier) instead of Claude. Triage fills `incidents.ai_suggestion` ~5 s after `reportIncident` (team_id is always a real team or null). Push: each alert is sent once, to the same people who see it in the app (public alerts: everyone with a token). Tap opens `data.url`: `/critical-alert?id=<alert id>` (critical crew alerts), `/crew/alerts`, or `/fan/news` (public). Android channel `default`. |
| 2026-12-12 | `exits` live on Supabase with Realtime (no signature changes). Same exits, order and ranking as the mock; who may update a gate (organizers, staff whose current shift is at that exit) matches the mock. No 45 s queue drift on the real backend: gates change only when someone updates them. |
| 2026-12-12 | `cleanup` live on Supabase with Realtime (no signature changes). Same rules as the mock; the database enforces them too (migration 0014): volunteers change only their checklist, photos and status, 'done' needs the full checklist and an "after" photo, leads can only verify. Photos go to `cleanup-photos/<event_id>/...` (`*_photo_url` = signed URL, 1 hour). Differences: `getMyCleanupAssignment` returns null for non-crew instead of throwing; in `listCleanupProgress` volunteers see only their own assignments (leads and organizers see all). |
| 2026-12-12 | `recap` live on Supabase (no signature changes). Moment photos go to the public `moments` bucket (`<event_id>/...`, `photo_url` = public URL). `publishRecap` sends "Your About Last Night is ready" to everyone with a push token, once per recap (tap opens `/fan/recap/<day>`); migration 0015. `deleteMoment` also deletes the photo file. Fix (mock too): `updateMoment` with only some fields no longer resets `is_highlight` and `sort`. |
| 2026-12-12 | Fix (no signature changes): every `subscribeTo*` now opens its own uniquely named Realtime channel, so several screens can subscribe to the same table at once (before: "cannot add postgres_changes callbacks ... after subscribe()"). Unsubscribe still removes the channel. Venue map: the demo event now points to a real image in the `venue-maps` bucket (`<event_id>/venue.png`, the `venue-map.svg` from the apps as 1600x1000 PNG); `getVenueMapUrl` also returns full http URLs unchanged. |
| 2026-12-12 | HackStage rule 9.1 (no real artists without permission): the line-up uses invented names (Nova Reyes, Kairo Blaze, Vanta Kid, Marlo Vance, Zuri Lane, Glitchbell, Rocket Juno, Ezra North, Dex Harlan, Static Mo, Riot Twins, Vlad Corsar, Andrei Solar, Blocul 90, Rux, Tudor Vânt, Max Recif, Sabia, Matei Rimă), same ids, genres and times. `spotify_url` / `youtube_url` are `null` everywhere (columns kept, in case the organizers allow real artists). Alert and recap texts updated too; no real festival name in the data. Mock + seed + live database (text only, no reseed). |
| 2026-12-12 | Added `recap.createRecap(eventId, day)` (for Luca, since there is no AI draft): empty draft titled "About Last Night", `day` = `YYYY-MM-DD` (schema `recapDaySchema`, else `invalid_input`). Idempotent on event + day: calling it again, or for a day that already has a recap, returns that recap unchanged (draft or published). Organizer only, others get `forbidden`. Mock + Supabase (uses the existing `unique (event_id, day)`, no migration). |
| 2026-12-12 | `auth.joinEvent` live: Edge Function `join-event` deployed (no signature changes). Checks the code on the server, uses it once (`used_count`, respects `max_uses`, safe when two people join at once) and adds you with the code's role and team. Already a member of that event → your membership is returned unchanged and the code is not used (mock too, so an organizer can't demote themselves by typing a crew code). Errors: bad code → `invalid_invite_code`; offline → `network`; server problem → `unknown` (before, everything looked like a bad code). |
| 2026-12-13 | Sellers, offers and the setup phase (for Luca, Maria, Rareș). Mock + Supabase (migration 0016), seed regenerated. **Role `seller`** in `ROLES` (`Record<Role, …>` maps need a `seller` entry); `Activation.seller_id`; invite code `ECHO-SELLER`; demo account `seller@redirect.demo` (Fizzwave stands). A seller counts as an event member for reading (like staff) but writes only the offers and queue of their own stands. **New `api.offers`** (tables `offers`, `offer_claims`): see the section above. Claims are created and redeemed only through database functions (`activate_offer`, `redeem_offer_code`), so codes are unique, `max_claims` holds and a coupon is used once. A fan keeps seeing an offer they activated even if it is turned off later. `Offer.image_path` holds a full URL for now (no upload yet). **Phase `'setup'`** first in `EVENT_PHASES` (`Record<EventPhase, …>` maps need it); the default phase stays `'live'`. **Setup zones**: `CleanupZone.kind` (`'setup' \| 'cleanup'`, `CLEANUP_KINDS`); `cleanup.getMyCleanupAssignment` / `listCleanupProgress` and `admin.cleanupZones.list` take `kind` (default `'cleanup'`, so current calls are unchanged). Same checklist, photos, done and verify rules. Seed: 4 setup zones (Main Field, Food Court, Brand Alley, Camping); the volunteer demo account has setup zone Brand Alley. |
| 2026-12-13 | Added `admin.createAccounts(eventId, accounts)` (for Luca): the organizer creates email + password accounts with a role and team, no invite code. Schema `accountInputSchema` (`email`, `display_name`, `role`, `team_id?`, `phone?`, `password?` 8+ chars, generated when left out). One `AccountResult` per row, in order: `created` (new account, `password` returned once), `added` (email already had an account, now joins the event; password unchanged), `updated` (already a member, role/team changed), `failed` (`error`, e.g. unknown team, or your own account). Supabase: new Edge Function `create-accounts` (service role, organizer check, email confirmed); needs `supabase functions deploy create-accounts`. Mock: new accounts can sign in at once (any password). |
| 2026-12-13 | Bigger demo crew (for everyone; Luca). Mock + seed regenerated, run on Supabase on 2026-12-13 (Robert; `rls-check` updated: the demo volunteer now has 13 team tasks and a shift on each day). New file `mocks/crew-roster.ts`: 27 more logins (40 in the seed, all with `DEMO_PASSWORD`, emails `firstname.lastname@redirect.demo`; sellers `roxana.glowza`, `ovidiu.saltline`, `carla.wavecraft`; second organizer `bogdan.iordache`), two new teams **Security** and **Cleanup & Recycling** (`TEAM_IDS.security`, `TEAM_IDS.cleanup`), 27 more shifts over both days (day 1 done / now / night, day 2) with on-time, late and missing check-ins, 34 more tasks. Every brand stand has a seller (`SELLER_BY_BRAND`, `Activation.seller_id`). New id helpers `crewId(n)` (from 14) and `shiftId(n)` (from 7); existing ids unchanged. `mockAccounts` (mobile demo picker) unchanged; `allMockAccounts` includes the roster. No schema or signature changes. Live ops numbers change: some current posts now have people not checked in. |
