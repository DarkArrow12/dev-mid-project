# Architecture and tech stack

**Status:** updated 2026-12-25 with the first code. What the app does is in [spec.md](spec.md); this file covers how it's built and why.

## In short

- **The app:** React Native code built with **Expo**, shipped as a **website first**. Later, the same code can produce Android and iOS apps.
- **The backend:** **Supabase**, a hosted service that gives us a Postgres database, login, live updates and file storage. We write the database tables, the access rules and small functions, not a whole server.
- **Our own server:** in version 2 we add **a small Node.js server of our own** for one real job: working out lift-and-slope directions to a friend.
- **Map data:** lifts and slopes come from **OpenSkiData**, a cleaned-up version of OpenStreetMap, which is free and community-made.
- **Where it runs:** on each developer's own computer for the MVP. Supabase runs in Docker. No cloud hosting yet.

## The whole system

Dashed boxes come later.

```mermaid
flowchart TB
  subgraph Phone["Browser on a phone or laptop"]
    Screens["Screens<br/>src/app, src/features"]
    Core["Rules and calculations<br/>src/core"]
    Ports["What the app needs from a backend<br/>src/api/ports.ts"]
    Adapter["Supabase adapter<br/>src/api/supabase"]
    Map["Map (MapLibre)"]
    Screens --> Core
    Screens --> Map
    Screens --> Ports
    Ports --> Adapter
  end

  subgraph Supabase["Supabase (Docker on your computer)"]
    Auth["Login"]
    Functions["Public functions<br/>join, share position, what changed"]
    Rules["Access rules<br/>on every table"]
    DB[("Postgres")]
    Live["Live signals"]
    Functions --> Rules --> DB
    DB -- "something changed" --> Live
  end

  SkiData["OpenSkiData files<br/>lifts and slopes"] -- "our script, once per resort" --> Map
  RouteServer["Our route server<br/>version 2"]

  Adapter -- "HTTPS" --> Auth
  Adapter -- "HTTPS" --> Functions
  Live -- "WebSocket" --> Adapter
  Ports -.-> RouteServer

  style RouteServer stroke-dasharray: 5 5
```

**How to read it:** a screen never talks to Supabase. It asks through `ports.ts`, in the app's own words. The adapter translates. In the database, every request passes the access rules, even if someone skips our app and calls it directly.

## The stack and why

| Piece | Choice | Why | Basis |
|---|---|---|---|
| UI framework | **React Native + Expo**, with Expo Router for navigation | One codebase for web now and phone apps later. The team prefers it. | Team decision, 2026-12-14 |
| First platform | **Web** (single-page app: one HTML file, and the code draws every page) | The demo runs in a browser. No app store needed. | Team decision |
| Language | **TypeScript** | Two people and their AI agents share the code. Types catch mismatches between screens and database rows before they run. Supabase can generate types straight from the database. | Agent's proposal |
| Backend | **Supabase** (hosted Postgres, Auth, Realtime, Storage, Edge Functions) | Gives login and live updates without hand-building them, which leaves time for the graded frontend. The database is standard Postgres and can move to another host; login and live updates are Supabase-specific (see "Scaling"). | Team chose the recommended option, 2026-12-14 |
| Own server | **Node.js + TypeScript route service** (version 2 only) | Real server code on a feature that matters (directions), instead of hand-written login plumbing. | Same decision |
| Live updates | **Supabase Realtime "Broadcast from database"** on a private channel per trip, carrying an empty "something changed" signal | Supabase recommends Broadcast for scale and security. It also stores every such message for 72 hours, so the message must not hold a location. | Supabase docs, read 2026-12-25 |
| Map rendering | **MapLibre GL JS** inside an Expo **DOM component** (a file starting with `'use dom'`) | Expo's own map component runs on Android and iOS only, not on the web. A DOM component is normal web code that runs directly in the browser, and Expo can later embed the same component inside the phone app, so the map shouldn't need rewriting. | Expo docs. **To confirm with a small trial before building on it.** |
| Map background | A free map-tile provider (builder picks, for example OpenFreeMap or MapTiler's free plan) | We draw our own lift and slope layer on top. | Builder's call |
| Lift/slope data | **OpenSkiData** (`runs.geojson` and `lifts.geojson` from openskidata.org), cut down to one resort by our script and saved in the repo | It's OpenStreetMap data with overlapping pieces merged and difficulties normalised, rebuilt daily. Cleaning it ourselves would repeat that work. Licence: ODbL, which asks for credit and for sharing changes to the data. | Look-first search, 2026-12-25. Approved by Avraham |
| Location | `expo-location` (watching the position while the app is open) | Works in browsers while the page is open. Background location needs an installed app (later). | Expo docs |
| Tests | Jest (Expo's `jest-expo` setup) for logic and screens. Playwright for the whole app in a real browser. | A saved test runs again on every Pull Request, so a finished feature is never checked by hand twice. See [workflow.md](workflow.md). | Agent's proposal |
| CI | GitHub Actions on every Pull Request | Lint, type check, tests, web build. See [workflow.md](workflow.md). | Agent's proposal |
| Hosting (web, after the MVP) | A static host with automatic preview links per Pull Request (builder picks: Vercel, Netlify, or Expo's EAS Hosting) | The reviewer can open the change on a phone before approving it. | Builder's call |

### Backend approaches we considered

1. **Supabase only.** Fastest. You learn SQL, data modelling and access rules, but write little server code.
2. **Our own Node.js server + hosted Postgres + WebSockets.** You learn the most backend, but it's the most work. A big part of the six weeks would go into plumbing the demo doesn't show, and hand-written login is easy to get wrong. That works against "frontend is the main thing".
3. **Supabase for the plumbing + our own small server for routing.** **Chosen:** Supabase in version 1, the route server added in version 2. This gives real server experience where it matters.

We dropped Firebase: its database isn't SQL, and this app's data is relational (users, trips, members, locations). Postgres also moves between providers easily, which is part of the scaling plan.

## Folder structure

`src/app` for routes is Expo's own default. Folders appear when the first file needs them.

```
src/
  app/                    routes only: thin files that put features on a screen (Expo Router)
  features/<name>/        one folder per feature: its screen parts and hooks
  components/             UI pieces shared by two or more features
  theme/                  colours, text sizes and spacing, in one place
  core/                   plain TypeScript rules and calculations, tests next to each file
  api/
    ports.ts              what the app needs from a backend, in the app's words
    index.ts              picks the backend
    supabase/             the only code that knows Supabase
data/resorts/<slug>/      lifts and slopes of one resort
scripts/                  setup and one-off tools
supabase/
  config.jsonc            settings of the local Supabase
  migrations/             every database change is a SQL file, reviewed in a PR
  tests/                  database tests: who can see and do what
  seed.sql                test data for local development
server/                   the route service (version 2)
docs/                     spec, architecture, endpoints, app guide, workflow
.github/                  automatic checks and the PR template
```

**Why `src/api` is the only door:** if screens called Supabase directly, swapping or adding a backend (the route server, a different database host at scale) would mean touching every screen. With one door, only `src/api` changes. **Why `src/core` has no React Native or browser code:** that logic can be reused anywhere (the phone app, the route server) and tested without a browser.

## Data model (version 1)

Every table that holds trip data is keyed by `trip_id`, and every trip has a `resort_id`. Nothing assumes there's only one of anything.

| Table | Columns (main ones) | Notes |
|---|---|---|
| `profiles` | `id` (= the user's login id), `display_name`, `created_at` (a photo may come later) | One row per user, created at signup |
| `resorts` | `id`, `slug` (`val-thorens`), `name`, `country`, `center_lat`, `center_lng`, `bbox` | Seeded with Val Thorens |
| `trips` | `id`, `resort_id`, `name`, `starts_on`, `ends_on`, `demo_mode` (bool), `revision`, `created_by`, `created_at` | `revision` goes up with every change that affects the map |
| `trip_invites` | `trip_id`, `code` (unique, 128 random bits), `created_at` | Kept apart from `trips`, so reading a trip never shows its code by accident |
| `trip_members` | `trip_id`, `user_id`, `role` (`owner`/`member`), `sharing_enabled` (bool), `revision`, `joined_at` | Primary key is (`trip_id`, `user_id`). At most 50 members per trip. `revision` is the trip's number at this member's last change |
| `member_locations` | `trip_id`, `user_id`, `lat`, `lng`, `accuracy_m`, `measured_at` | **One row per member per trip**, overwritten on each update. No table, message, log or phone cache of ours keeps old positions. (Postgres itself keeps an overwritten row on disk until its automatic clean-up.) |
| `location_requests` | `id`, `trip_id`, `from_user`, `to_user`, `created_at`, `answered_at` | The "Where are you?" button |
| `push_subscriptions` | `id`, `user_id`, `endpoint` (unique), `p256dh`, `auth`, `created_at` | Browser push details, for notifications |

**Later, without breaking anything:** a `groups` table for friend groups that last across trips (with an optional `trips.group_id`); `lifts`/`pistes` tables, or a graph file for the route server, in version 2; `challenges`, `photos`, `likes` in version 3.

## How live location works

**The idea:** the live message only says "something changed in this trip". The phone then asks "what changed since number 41?" and gets exactly that. The first question, "since 0", returns everyone: the snapshot. Later ones return only the changes: the delta.

```mermaid
sequenceDiagram
  participant Bob as Bob's phone
  participant DB as Database
  participant Live as Live channel of the trip
  participant Alice as Alice's phone

  Alice->>Live: Listen to this trip (members only)
  Alice->>DB: What changed since 0?
  DB-->>Alice: Everyone, up to number 41

  Bob->>DB: My position, measured at 10:00:05
  Note over DB: Is Bob a member? Is sharing on?<br/>Is it newer than the last one?
  Note over DB: Save it as number 42
  DB->>Live: "Something changed" (no name, no place)
  Live-->>Alice: "Something changed"
  Alice->>DB: What changed since 41?
  DB-->>Alice: Bob's new position, number 42

  Bob->>DB: Stop sharing
  Note over DB: Delete the position, number 43
  DB->>Live: "Something changed"
  Live-->>Alice: "Something changed"
  Alice->>DB: What changed since 42?
  DB-->>Alice: Bob is not sharing, number 43
  Note over Alice: Remove Bob's marker
```

1. **Listen first, then load.** Otherwise a change between the two is lost.
2. **Every change gets a number.** The database handles one change per trip at a time. A phone ignores anything with a number it already passed, so a late answer can't bring a marker back.
3. **Phones send every 5 seconds** when the person moved 10 metres or more, and within 15 seconds for smaller drift, which is within GPS error. Friends should see a move within about 10 seconds.
4. **The database limits the traffic,** because a limit inside our app can be skipped by calling the API directly: one update per person every 2 seconds, and one signal per trip every 2 seconds. After a signal, a phone asks at once and again just after 2 seconds, to catch changes made in the quiet gap.
5. **Safety net:** a phone also asks after a reconnect, when the page comes back to the front, and every 15 seconds, because Supabase doesn't promise that every message arrives.
6. **"Last seen" uses the time the position was measured.** The database refuses one that is more than 30 seconds old, older than the saved one, or in the future. Old markers fade.

**What it can't do:** prove that a position is real. Anyone can send a made-up place for themselves, and demo position depends on that.

## "Where are you?" flow

1. Alice taps the button on Bob, which inserts a `location_requests` row.
2. **In-app alert (must have):** Bob's app, if open, shows the request (delivered by the same broadcast mechanism). If Bob's sharing is on, it sends a fresh position right away. If it's off, it asks Bob "Share your location once?" and sends one position only if he agrees.
3. **Phone notification (nice to have; build after the in-app alert):** a Supabase Edge Function sends a web push notification to Bob's saved subscriptions. This needs a "service worker" file and a web app manifest added by hand to the Expo web build. It's a known time sink, so it comes last in version 1. On iPhone it only works once the app has been added to the home screen.

## Demo mode

When `trips.demo_mode` is on, **every phone works out the same fake skiers by itself.** Each fake skier follows real Val Thorens slope lines, and its position is calculated from the trip's id and the server's time. All phones use the same data file and the same slope order, so they agree to within about a second of skiing. So everyone sees the same skiers in the same places, with no server, no fake accounts, and no secret keys involved. This is the agent's proposal. A separate test script that pushes fake positions through the real live-update path is a reasonable extra for testing (builder's call).

## Security

- **Row-level security (RLS) on every table, from the first migration.** RLS means Postgres itself checks every read and write against rules. For example: "you can read a `member_locations` row only if you're a member of that trip and that member has sharing on"; "you can only write your own location row."
- **The private live-update channels have their own access rule:** only members of the trip can join that trip's channel.
- **Keys:** the app uses Supabase's **publishable key**, which is safe in a browser *because* RLS is on. The **secret key** skips every rule. It never goes in app code or git, only in server and Edge Function settings and in GitHub Actions secrets. Local values live in `.env.local` (ignored by git); `.env.example` lists the names with no values.
- **Login:** email and password with **confirmation emails switched off** for the demo. Supabase's built-in email only sends to the project's own team, at 2 emails an hour (from their docs). Real confirmation emails would need a separate email-sending service, which can wait until later.

## Scaling: what makes 1 → 100K a step and not a rewrite

- **Data:** everything is scoped by `trip_id` / `resort_id`, with indexes on those columns. More users means more rows, not new tables.
- **Database:** Postgres handles 100K users easily. Growing means a bigger Supabase plan. The database itself can move to another host, but the access rules use Supabase's login functions (`auth.uid()`), and login and live updates are Supabase services. Leaving Supabase means replacing those too, and keeping every backend call inside `src/api` is what keeps that change to one folder.
- **Live updates:** Supabase's free plan allows 200 connections and 100 messages a second for the whole project; Pro allows 10,000 and 2,500 (their docs, 2026-12-25). Each message counts once when sent and once per phone that receives it. With at most one signal per trip every 2 seconds, a trip costs (phones + 1) ÷ 2 messages a second: 30 phones cost about 16, and four trips of 12 cost 26. Without that limit, 30 phones sending every 5 seconds would cost 186.
- **Phone apps:** the code is already React Native, and the map is a DOM component Expo can embed. Going native means a "development build" for location while the phone is locked, not a rewrite.
- **What we deliberately don't build:** microservices, Kubernetes, our own login system.

## Environments

- **Local:** each developer runs the Supabase stack locally with the Supabase CLI (it uses Docker) and applies `supabase/migrations`. Nobody experiments on the shared database.
- **Hosted (later, not in the MVP):** one Supabase project. **Schema changes only happen through migration files merged to `main`, never by clicking in the dashboard.** That's how two people stay in sync.
- **Free-plan catch:** Supabase pauses a free project after about a week with little activity (from their docs). Use it in the week before the demo, or restore it from the dashboard.

## Decisions so far

| Date | Decision | Why | Basis | Decided by |
|---|---|---|---|---|
| 2026-12-14 | React Native + Expo, web first | Future phone app without a rewrite | Team preference | Avraham (with partner) |
| 2026-12-14 | Location only while the app is open, plus workarounds | Browsers can't read location from a locked phone | Browser behaviour; Expo docs | Avraham accepted |
| 2026-12-14 | Supabase now, our own route server in version 2 | Time, graded frontend, gradual backend learning | Comparison above | Avraham accepted the recommendation |
| 2026-12-14 | Feature order: find each other → directions → challenges | Directions matter more than challenges | Avraham | Avraham |
| 2026-12-14 | First commit straight to `main`; Pull Requests after that | An empty repo has no branch to open a PR against | Avraham's instruction | Avraham |
| 2026-12-25 | React Native is confirmed, and version 1 needs no server of our own | The mentor, who is on the team, chose it. Supabase with our own database functions and access rules is the backend | Team conversation | Mentor, Avraham |
| 2026-12-25 | The MVP runs on each developer's computer, no cloud | Learning and showing come first | Avraham's instruction | Avraham |
| 2026-12-25 | Live messages carry no location; the database limits how often they're sent | Supabase stores messages for 72 hours, and a limit in the app can be skipped | Supabase docs, independent design review | Avraham approved |
| 2026-12-25 | Ready-made ski data from OpenSkiData | The cleaning is already done | Search of existing projects | Avraham approved |
| 2026-12-14 | TypeScript, Broadcast for live updates, MapLibre in a DOM component, demo mode calculated on each phone, demo position, the consent prompt for "Where are you?" | Reasons in the tables above and in [open-questions.md](open-questions.md) | Docs + agent judgement + independent review | **Agent's proposal; open to change** |

## Left to the builder

Map-tile provider, web host, marker-fade thresholds, how long "keep screen on" lasts, how many days after a trip positions are deleted, state-management library, UI component styling, the exact SQL for the access rules (they must match the rules described above).
