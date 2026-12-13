# Redirect

**Redirect** este o platformă pentru festivaluri care leagă trei categorii de oameni în timp real:

- **Festivalierii** – aplicație mobilă: line-up și program personal, hartă, cozi la standuri, cupoane de la branduri, știri și alerte, ieșirea recomandată la plecare, navete și recap-ul „About Last Night”.
- **Echipa (crew)** – aceeași aplicație mobilă, după autentificare: tura curentă cu check-in prin QR, task-uri, raportare de incidente cu poză, alerte critice, starea porților de ieșire, zone de setup și curățenie cu checklist și poze înainte/după.
- **Organizatorii** – dashboard web: hartă live, check-in-uri, incidente, alerte, ieșiri, echipe, ture, task-uri, conturi și coduri de invitație, line-up, activări, navete, info, curățenie și recap.

Evenimentul demo este **Echo Fields 2026** (slug `echo-fields-2026`), un festival pe malul mării cu scenele Main, Sunrise și Palm, 3 ieșiri și standuri de branduri. Artiștii, brandurile și persoanele din date sunt inventate (regula HackStage 9.1).

Proiect realizat la **HackStage 2026** de echipa *domnulaborant*.

---

## Cuprins

1. [Arhitectură](#arhitectură)
2. [Structura repo-ului](#structura-repo-ului)
3. [Cerințe](#cerințe)
4. [Pornire rapidă (mod mock)](#pornire-rapidă-mod-mock)
5. [Rulare cu backend-ul real (Supabase)](#rulare-cu-backend-ul-real-supabase)
6. [Conturi și coduri demo](#conturi-și-coduri-demo)
7. [Fazele evenimentului](#fazele-evenimentului)
8. [Funcționalități](#funcționalități)
9. [Scripturi](#scripturi)
10. [Teste pe backend](#teste-pe-backend)
11. [Deploy](#deploy)
12. [Cum lucrăm](#cum-lucrăm)

---

## Arhitectură

```
┌───────────────────────┐     ┌───────────────────────┐
│  apps/mobile (Expo)   │     │  apps/web (Next.js)   │
│  fani + crew          │     │  dashboard organizator│
└──────────┬────────────┘     └───────────┬───────────┘
           │   createRedirectApi(...)     │
           └──────────────┬───────────────┘
                ┌─────────▼──────────┐
                │ packages/shared    │  tipuri, scheme zod, API, mock-uri, utilitare
                │ (@redirect/shared) │
                └─────────┬──────────┘
          mock: true      │      client: supabase
       (date în memorie)  │
                ┌─────────▼──────────┐
                │ Supabase           │  Postgres + RLS, Auth, Realtime,
                │                    │  Storage, Edge Functions
                └────────────────────┘
```

- Ambele aplicații vorbesc **doar** prin `@redirect/shared`. Nicio aplicație nu apelează Supabase direct pentru date.
- Același API are două implementări: **mock** (date în memorie, cu evenimente „live” simulate) și **Supabase** (backend-ul real). Comutarea se face cu o variabilă de mediu (`*_USE_MOCKS`).
- Regulile de acces sunt în baza de date (Row Level Security), nu în aplicații.
- Actualizările live (alerte, incidente, cozi, ieșiri, check-in-uri, navete…) vin prin **Supabase Realtime**.
- Contractul complet al API-ului (funcții, erori, ce returnează fiecare) este în [docs/CONTRACT.md](docs/CONTRACT.md).

### Stack

| Parte | Tehnologii |
| --- | --- |
| Mobil | Expo 58, React Native 0.88, Expo Router, TanStack Query, react-hook-form + zod, Reanimated, expo-notifications, expo-camera |
| Web | Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS 4, TanStack Query, lucide-react, sonner |
| Shared | TypeScript, zod 4, supabase-js |
| Backend | Supabase: Postgres, RLS, Auth, Realtime, Storage, Edge Functions (Deno) |
| AI | Doar triajul opțional al incidentelor (Google Gemini, în Edge Function `triage-incident`) |
| Monorepo | pnpm workspaces (`pnpm@12.29.0`) |

---

## Structura repo-ului

```
.
├── apps/
│   ├── mobile/                 # aplicația Expo (fani + crew)
│   │   ├── app/                # rute Expo Router
│   │   │   ├── (auth)/         # login, join (cod de invitație), seller
│   │   │   ├── fan/            # line-up, program, hartă, activări, știri, plecare, recap
│   │   │   ├── crew/           # tura mea, task-uri, echipă, alerte, incidente, poartă, curățenie, recap
│   │   │   └── critical-alert.tsx
│   │   └── src/
│   │       ├── components/     # componente UI comune (inclusiv harta)
│   │       ├── features/       # fan/ și crew/: componente, hooks, utilitare
│   │       ├── lib/            # api, env, sesiune, notificări, faza evenimentului
│   │       └── theme/
│   └── web/                    # dashboard Next.js
│       └── src/
│           ├── app/
│           │   ├── login/
│           │   └── events/[slug]/   # câte o pagină per modul (+ crew/ și seller/)
│           ├── components/     # componente per modul + ui/
│           └── lib/            # api, sesiune, query-uri, realtime, autopilot mulțimi
├── packages/
│   └── shared/                 # @redirect/shared
│       └── src/
│           ├── api/            # câte un namespace: auth, events, map, crew, incidents, ...
│           ├── mocks/          # datele demo (sursa și pentru seed.sql)
│           ├── schemas/        # scheme zod pentru formulare și input
│           ├── types/          # tipuri de domeniu, enum-uri, tipuri generate din DB
│           └── utils/          # timp, hartă, audiență alerte, clasament ieșiri
├── supabase/
│   ├── migrations/             # 0001_schema … 0016_sellers_offers_setup
│   ├── functions/              # Edge Functions (Deno)
│   ├── scripts/generate-seed.ts
│   ├── seed.sql                # generat din mock-uri
│   └── tests/                  # verificări pe backend-ul real (RLS, API, funcții)
└── docs/
    ├── CONTRACT.md             # contractul API @redirect/shared + changelog
    └── demo-script.md
```

---

## Cerințe

- **Node.js** 20 sau mai nou
- **pnpm** 12.29.0 (versiunea fixată în `package.json`; cel mai simplu: `corepack enable`)
- Pentru mobil: aplicația **Expo Go** pe telefon, sau un emulator Android / simulator iOS
- Pentru backend-ul real: **Supabase CLI** și acces la proiectul Supabase al echipei

---

## Pornire rapidă (mod mock)

Modul mock nu are nevoie de niciun cont sau cheie: toate datele sunt în memorie și se resetează la reîncărcare.

```bash
# 1. Dependențe (o singură dată, din rădăcina repo-ului)
pnpm install

# 2. Variabile de mediu
cp apps/mobile/.env.example apps/mobile/.env
# pentru web creează apps/web/.env.local cu:
#   NEXT_PUBLIC_USE_MOCKS=true

# 3a. Dashboard-ul web  → http://localhost:3000
pnpm dev:web

# 3b. Aplicația mobilă  → scanează QR-ul cu Expo Go
pnpm dev:mobile
```

Pagina principală a dashboard-ului deschide direct evenimentul demo (`/events/echo-fields-2026`).

În modul mock:

- orice parolă merge pentru conturile demo;
- toate orele sunt relative la momentul pornirii aplicației: prima seară e live acum, a doua începe în ~21 h;
- apare o alertă falsă la fiecare 60 s, cozile la ieșiri se schimbă la ~45 s, aglomerația unei zone la ~30 s, întârzierea unei navete la ~60 s;
- **fiecare aplicație are propria memorie**: ce schimbi în dashboard nu se vede pe telefon. Pentru o demonstrație în care cele două comunică, folosește backend-ul real.

---

## Rulare cu backend-ul real (Supabase)

### 1. Variabile de mediu

`apps/web/.env.local`

```env
NEXT_PUBLIC_SUPABASE_URL=https://<proiect>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
NEXT_PUBLIC_USE_MOCKS=false
# opțional, implicit echo-fields-2026
NEXT_PUBLIC_EVENT_SLUG=echo-fields-2026
```

`apps/mobile/.env`

```env
EXPO_PUBLIC_SUPABASE_URL=https://<proiect>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key>
EXPO_PUBLIC_USE_MOCKS=false
EXPO_PUBLIC_EVENT_SLUG=echo-fields-2026
```

Doar cheia **anon** ajunge în aplicații. Cheia `service_role` și cheia Gemini stau numai în secretele Supabase.

### 2. Baza de date (doar dacă pornești un proiect Supabase nou)

```bash
supabase link --project-ref <ref>
supabase db push                    # aplică supabase/migrations/*
pnpm db:seed:gen                    # regenerează supabase/seed.sql din mock-uri
# rulează apoi supabase/seed.sql în SQL Editor (sau psql) pe proiect
pnpm db:types                       # regenerează packages/shared/src/types/database.ts
```

`seed.sql` folosește `now() ± interval`, deci orele sunt relative la momentul rulării. **Rulează seed-ul din nou chiar înainte de o demonstrație**, ca prima seară să fie „acum”.

Bucket-urile de Storage (`venue-maps`, `incident-photos`, `cleanup-photos`, `moments`) sunt create de migrații. Harta evenimentului trebuie încărcată manual în `venue-maps` la `<event_id>/venue.png`.

### 3. Edge Functions

| Funcție | Rol |
| --- | --- |
| `join-event` | Verifică un cod de invitație și adaugă utilizatorul în eveniment cu rolul și echipa codului |
| `create-accounts` | Organizatorul creează conturi email + parolă direct (fără cod), până la 200 odată |
| `send-push` | Trimite notificări push pentru alerte și pentru recap-ul publicat (apelată prin webhook-uri din DB) |
| `triage-incident` | Opțional: sugestie AI (categorie, prioritate, echipă) pentru un incident raportat |
| `ask-assistant`, `shift-briefing`, `plan-cleanup`, `generate-recap` | Există în repo, dar **nu sunt folosite** de aplicații (funcțiile AI au fost scoase din produs) |

```bash
supabase secrets set GEMINI_API_KEY=<cheie>          # doar pentru triage-incident
supabase secrets set GEMINI_MODEL=<model>            # opțional
supabase functions deploy join-event
supabase functions deploy create-accounts
supabase functions deploy send-push
supabase functions deploy triage-incident
```

`SUPABASE_URL` și `SUPABASE_SERVICE_ROLE_KEY` sunt puse automat de Supabase în Edge Functions.

---

## Conturi și coduri demo

Pe backend-ul real, toate conturile demo au parola `DEMO_PASSWORD` din [packages/shared/src/mocks/ids.ts](packages/shared/src/mocks/ids.ts). În modul mock merge orice parolă.

| Cont | Rol | Ce vezi |
| --- | --- | --- |
| `organizer@redirect.demo` | organizator | dashboard-ul web complet |
| `lead@redirect.demo` | lead echipa Entrance | check-in făcut la North Gate; poate verifica zone, reasigna task-uri, trimite alerte echipei |
| `staff@redirect.demo` | staff | postat la **Exit A**, check-in făcut (ecranul poarta de ieșire) |
| `volunteer@redirect.demo` | voluntar | North Gate, **fără check-in încă**, are task-uri, zonă de curățenie Food Court, zonă de setup Brand Alley |
| `seller@redirect.demo` | seller | standurile Fizzwave și ofertele lor; validează cupoane |

Pe lângă acestea, seed-ul conține încă ~27 de persoane (`prenume.nume@redirect.demo`), două echipe în plus (Security, Cleanup & Recycling), ture pe ambele zile și task-uri, ca dashboard-ul să arate ca la un eveniment real. Lista completă: [packages/shared/src/mocks/crew-roster.ts](packages/shared/src/mocks/crew-roster.ts).

**Festivalierii** nu au cont: intră cu butonul „I'm a festival-goer” (autentificare anonimă).

**Coduri de invitație** (ecranul *Join* din aplicația mobilă):

| Cod | Rol |
| --- | --- |
| `ECHO-LEAD` | lead |
| `ECHO-STAFF` | staff |
| `ECHO-VOL` | voluntar |
| `ECHO-SELLER` | seller (fără echipă; organizatorul îi atribuie apoi standul) |

---

## Fazele evenimentului

Evenimentul trece prin faze, iar ambele aplicații își schimbă ecranele după faza curentă:

| Fază | Ce se întâmplă |
| --- | --- |
| `setup` | montaj: zone de setup cu checklist și poze |
| `live` | festivalul e în desfășurare (faza implicită) |
| `exit` | plecarea: ieșirea recomandată, cozi la porți, navete |
| `cleanup` | curățenie: zone, checklist, poze înainte/după, verificare de lead |
| `ended` | recap-ul „About Last Night” |

Organizatorul schimbă faza din dashboard (*Phase switcher* din bara de sus). În modul mock, aplicațiile au și un comutator de fază pentru demo.

---

## Funcționalități

### Aplicația mobilă – festivalieri (`/fan`)

- **Line-up** pe zile și scene, pagină de artist, *Now playing*, întârzieri live
- **My schedule**: favorite, avertizare la suprapuneri, memento-uri
- **Hartă** cu puncte de interes, zone și nivelul de aglomerație
- **Activări**: standuri de branduri cu coada live și **cupoane** (activezi o ofertă și primești un cod de 6 caractere)
- **News**: alerte publice, primite și ca notificări push
- **Leaving**: ieșirea recomandată după locul în care ești (timp de mers + coadă), navete spre Costinești, Constanța și Olimp
- **Recap**: povestea serii trecute, cu momente, statistici personale și distribuire

### Aplicația mobilă – crew (`/crew`)

- **Now**: tura curentă sau următoare, check-in / check-out prin **scanare QR** la post
- **Tasks**: lista de task-uri, schimbare de status; lead-ul reasignează task-urile echipei
- **Team** (lead): cine e la post, cine întârzie, contacte
- **Report**: raportare de incident cu categorie, locație pe hartă și poză
- **Alerts** și ecranul **critical alert** pe tot ecranul pentru alertele critice
- **Exit gate** (staff la o ieșire): deschis/închis, nivelul cozii, minute de așteptare
- **Cleanup / setup**: zona mea, checklist, poze înainte/după, „done”; lead-ul verifică zonele
- **Info**: pagini și contacte pentru crew; **Recap** de tură

### Aplicația mobilă – seller

- ofertele propriilor standuri și validarea cupoanelor după cod

### Dashboard web – organizator (`/events/[slug]`)

| Pagină | Rol |
| --- | --- |
| Live ops | hartă live, aglomerație pe zone (cu *autopilot*), acoperirea posturilor, feed de incidente, ieșiri |
| Setup | progresul zonelor de montaj |
| Check-ins | cine a făcut check-in, cine întârzie, cine lipsește |
| Incidents | tabel + detalii, status, echipă, sugestia AI (dacă e activă) |
| Alerts | compunere cu audiență (toți / crew / echipă / zonă), previzualizare, istoric |
| Exits | starea porților și cozile |
| Map | editor de hartă: puncte de interes și zone |
| Teams, Shifts, Tasks | echipe, ture cu asignări, task-uri |
| Accounts, Invites | creare conturi (inclusiv import CSV) și coduri de invitație cu QR |
| Line-up | artiști, seturi, status și întârzieri |
| Activations | standuri, seller, cozi, oferte |
| Shuttles | linii și plecări, întârzieri și anulări |
| Info | pagini de informații și contacte |
| Cleanup | zone, asignări, progres pe hartă, verificare |
| Recap | momente (poze), editor de slide-uri, publicare cu push |

Lead-urile și sellerii au și ei o versiune redusă a dashboard-ului (`/crew/...`, `/seller/...`).

---

## Scripturi

Din rădăcina repo-ului:

| Comandă | Ce face |
| --- | --- |
| `pnpm dev:web` | pornește dashboard-ul Next.js pe `http://localhost:3000` |
| `pnpm dev:mobile` | pornește Expo (Metro) pentru aplicația mobilă |
| `pnpm typecheck` | verificare TypeScript în toate pachetele |
| `pnpm db:seed:gen` | regenerează `supabase/seed.sql` din mock-urile din `packages/shared` |
| `pnpm db:types` | regenerează tipurile bazei de date din proiectul Supabase legat |

În `apps/web`: `pnpm build`, `pnpm start`, `pnpm lint`.
În `apps/mobile`: `pnpm android`, `pnpm ios`, `pnpm web`.

---

## Teste pe backend

Scripturile din [supabase/tests/](supabase/tests/) rulează pe proiectul Supabase **real** cu conturile demo și citesc URL-ul și cheia anon din `apps/web/.env.local`. Lasă datele cum le-au găsit.

```bash
cd packages/shared
pnpm exec tsx ../../supabase/tests/rls-check.ts        # ce vede fiecare rol (RLS)
pnpm exec tsx ../../supabase/tests/api-check.ts        # namespace-urile API pe Supabase
pnpm exec tsx ../../supabase/tests/functions-check.ts  # Edge Functions (consumă o cerere Gemini)
```

Fiecare verificare afișează `PASS` / `FAIL`.

---

## Deploy

- **Web**: Vercel, cu *Root Directory* `apps/web`. pnpm este fixat prin `packageManager`, deci Vercel instalează aceeași versiune ca local. Setează în Vercel variabilele `NEXT_PUBLIC_*` de mai sus.
- **Mobil**: Expo (Expo Go pentru demo, sau EAS Build pentru un APK/IPA). Variabilele `EXPO_PUBLIC_*` se citesc la build.
- **Backend**: migrațiile și Edge Functions se aplică cu Supabase CLI (vezi mai sus).

---

## Cum lucrăm

- Fiecare membru lucrează pe propriul branch și deschide un **merge request** în `main` pe GitLab; nu se face push direct în `main`.
- Descrierea MR-ului urmează [.github/pull_request_template.md](.github/pull_request_template.md): ce face, ce fișiere atinge, cum se testează.
- Orice schimbare de semnătură în `@redirect/shared` se anunță și se trece în changelog-ul din [docs/CONTRACT.md](docs/CONTRACT.md) **înainte** de merge.
- Tipurile și enum-urile vin numai din `@redirect/shared`; nu se redefinesc în aplicații.
- Formatarea: Prettier (configurația din [.prettierrc](.prettierrc)).
