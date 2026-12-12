# Redirect API contract (`@redirect/shared`)

Owner: Robert. Any signature change is announced in `#contract` and logged at the bottom of this file **before** merge.

## Setup

```ts
import { createRedirectApi } from '@redirect/shared';

// real backend (the app creates the Supabase client in src/lib/supabase.ts)
const api = createRedirectApi({ client: supabase });
// mock mode (EXPO_PUBLIC_USE_MOCKS / NEXT_PUBLIC_USE_MOCKS = true)
const api = createRedirectApi({ mock: true });
```

- Every function is async and throws only `RedirectApiError` (`message` is safe to show, `code` is one of
  `not_authenticated | not_found | forbidden | invalid_input | invalid_invite_code | network | not_implemented | unknown`).
- `subscribe*` functions return an `Unsubscribe` function; call it in the effect cleanup.
- Types (`Event`, `Membership`, `Role`, `EventPhase`...) come from `@redirect/shared`; never redefine them.
  Fields are snake_case, like the database. Times are ISO strings, map coordinates are relative (0..1).

## Mock mode

- Demo event slug: `DEMO_EVENT_SLUG` (`'echo-fields-2026'`). Times are relative to now, so the festival is always live.
- Demo accounts (any password works in mock mode; `DEMO_PASSWORD` on the real backend):
  `organizer@redirect.demo`, `lead@redirect.demo`, `staff@redirect.demo`, `volunteer@redirect.demo`.
  They already have a membership in the demo event (team Entrance, except the organizer).
- Invite codes: `ECHO-LEAD`, `ECHO-STAFF`, `ECHO-VOL`.
- `setMockPhase('live' | 'exit' | 'cleanup' | 'ended')` switches the phase and fires `subscribeToPhase`.
- Mutations persist in memory until the app reloads.

## Available now

### `api.auth`

| Function | Returns | Notes |
| --- | --- | --- |
| `signIn(email, password)` | `AuthUser` | crew and organizers |
| `signInAnonymously()` | `AuthUser` | festival-goers, `is_anonymous: true` |
| `signOut()` | `void` | |
| `getCurrentUser()` | `AuthUser \| null` | session restored from storage; call on app start |
| `onAuthStateChange(cb: (user: AuthUser \| null) => void)` | `Unsubscribe` | sign in / out / refresh |
| `joinEvent(code)` | `Membership` | code is case-insensitive; sets role and team |
| `getMyMembership(eventId)` | `Membership \| null` | `null` = not crew (festival-goer) |

### `api.events`

| Function | Returns | Notes |
| --- | --- | --- |
| `getEvent(slug)` | `Event` | includes `phase` |
| `getVenueMapUrl(event)` | `string \| null` | public URL of the venue map image |
| `subscribeToPhase(eventId, cb: (phase: EventPhase) => void)` | `Unsubscribe` | |

All domain types are already exported (see `packages/shared/src/types/domain.ts`), including the ones for
namespaces that are not implemented yet.

## Coming next (signatures from the team plan, not callable yet)

`map`, `crew`, `incidents`, `alerts`, `exits`, `cleanup`, `lineup`, `activations`, `recap`, `info`, `admin`, `ai`.
Each one is added to `RedirectApi` with its mock implementation and logged below.

## Changelog

| Date | Change |
| --- | --- |
| 2026-12-12 | Initial contract: all enums and domain types; `auth` and `events` with mock + real implementations. Added `auth.getCurrentUser` and `auth.onAuthStateChange` (not in the original plan, needed by `SessionProvider`). |
