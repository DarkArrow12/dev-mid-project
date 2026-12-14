# Architecture and tech stack

**Status:** draft, written 2026-12-14. What the app does is in [spec.md](spec.md); this file covers how it's built and why.

## In short

- **The app:** React Native code built with **Expo**, shipped as a **website first**. Later, the same code can produce Android and iOS apps.
- **The backend:** **Supabase**, a hosted service that gives us a Postgres database, login, live updates and file storage. We write the database tables, the access rules and small functions, not a whole server.
- **Our own server:** in version 2 we add **a small Node.js server of our own** for one real job: working out lift-and-slope directions to a friend.
- **Map data:** lifts and slopes come from **OpenStreetMap**, which is free and community-made.

```
 phone / laptop browser
 ┌───────────────────────────────┐
 │  Expo app (React Native → web) │
 │  screens → src/api (only door) │
 └──────────────┬────────────────┘
                │ HTTPS + WebSocket
 ┌──────────────▼────────────────┐        ┌──────────────────────────┐
 │ Supabase                       │        │ Route server (version 2)  │
 │  • Auth (login)                │        │ Node.js + TypeScript      │
 │  • Postgres + access rules     │◄──────►│ "route from A to B"       │
 │  • Realtime (live updates)     │        │ reads lift/slope network  │
 │  • Storage (photos, version 3) │        └──────────────────────────┘
 │  • Edge Functions (push)       │
 └───────────────────────────────┘
```

## The stack and why

| Piece | Choice | Why | Basis |
|---|---|---|---|
| UI framework | **React Native + Expo**, with Expo Router for navigation | One codebase for web now and phone apps later. The team prefers it. | Team decision, 2026-12-14 |
| First platform | **Web** (static site) | The demo runs in a browser. No app store needed. | Team decision |
| Language | **TypeScript** | Two people and their AI agents share the code. Types catch mismatches between screens and database rows before they run. Supabase can generate types straight from the database. | Agent's proposal |
| Backend | **Supabase** (hosted Postgres, Auth, Realtime, Storage, Edge Functions) | Gives login and live updates without hand-building them, which leaves time for the graded frontend. The database is standard Postgres and can move to another host; login and live updates are Supabase-specific (see "Scaling"). | Team chose the recommended option, 2026-12-14 |
| Own server | **Node.js + TypeScript route service** (version 2 only) | Real server code on a feature that matters (directions), instead of hand-written login plumbing. | Same decision |
| Live updates | **Supabase Realtime "Broadcast from database"** on a private channel per trip | Supabase's docs recommend Broadcast over the simpler "Postgres Changes" for scale and security. | Supabase docs |
| Map rendering | **MapLibre GL JS** inside an Expo **DOM component** (a file starting with `'use dom'`) | Expo's own map component runs on Android and iOS only, not on the web. A DOM component is normal web code that runs directly in the browser, and Expo can later embed the same component inside the phone app, so the map shouldn't need rewriting. | Expo docs. **To confirm with a small trial before building on it.** |
| Map background | A free map-tile provider (builder picks, for example OpenFreeMap or MapTiler's free plan) | We draw our own lift and slope layer on top. | Builder's call |
| Lift/slope data | **OpenStreetMap**, exported once per resort into GeoJSON files (map data in JSON form). The export script is part of version 1, because the map needs it; version 2 builds the routing network from the same files. | Free. Checked on 2026-12-14: the Val Thorens area has about 55 real lifts (27 chairlifts, 18 gondolas, 2 cable cars) and 779 slope sections, almost all with a difficulty colour. | Our own check of the OpenStreetMap data |
| Location | `expo-location` (watching the position while the app is open) | Works in browsers while the page is open. Background location needs an installed app (later). | Expo docs |
| Tests | Jest (Expo's `jest-expo` setup) for logic. Manual browser checks for screens. | Logic (time formatting, throttling, routing) is easy to unit test. Screens are checked by hand in a browser. | Agent's proposal |
| CI | GitHub Actions on every Pull Request | Lint, type check, tests, web build. See [workflow.md](workflow.md). | Agent's proposal |
| Hosting (web) | A static host with automatic preview links per Pull Request (builder picks: Vercel, Netlify, or Expo's EAS Hosting) | The reviewer can open the change on a phone before approving it. | Builder's call |

### Backend approaches we considered

1. **Supabase only.** Fastest. You learn SQL, data modelling and access rules, but write little server code.
2. **Our own Node.js server + hosted Postgres + WebSockets.** You learn the most backend, but it's the most work. A big part of the six weeks would go into plumbing the demo doesn't show, and hand-written login is easy to get wrong. That works against "frontend is the main thing".
3. **Supabase for the plumbing + our own small server for routing.** **Chosen:** Supabase in version 1, the route server added in version 2. This gives real server experience where it matters.

We dropped Firebase: its database isn't SQL, and this app's data is relational (users, trips, members, locations). Postgres also moves between providers easily, which is part of the scaling plan.

## Folder structure (proposal)

```
app/                    screens; one file per route (Expo Router)
src/
  api/                  THE ONLY code that talks to Supabase or the route server
  core/                 plain TypeScript: no React Native, no browser APIs. Unit tested.
                        (time-ago text, distance, location throttling, later the routing helpers)
  features/             one folder per feature: auth/, trips/, map/, location/, demo/
  components/           shared UI pieces (buttons, cards, member list row)
data/resorts/<slug>/    lifts.geojson, pistes.geojson exported from OpenStreetMap
scripts/                one-off tools (for example the OpenStreetMap import)
supabase/
  migrations/           every database change is a SQL file here, reviewed in a PR
  seed.sql              test data for local development
server/                 the route service (version 2)
docs/                   spec, architecture, workflow
```

**Why `src/api` is the only door:** if screens called Supabase directly, swapping or adding a backend (the route server, a different database host at scale) would mean touching every screen. With one door, only `src/api` changes. **Why `src/core` has no React Native or browser code:** that logic can be reused anywhere (the phone app, the route server) and tested without a browser.

## Data model (version 1)

Every table that holds trip data is keyed by `trip_id`, and every trip has a `resort_id`. Nothing assumes there's only one of anything.

| Table | Columns (main ones) | Notes |
|---|---|---|
| `profiles` | `id` (= the user's login id), `display_name`, `avatar_url`, `created_at` | One row per user, created at signup |
| `resorts` | `id`, `slug` (`val-thorens`), `name`, `country`, `center_lat`, `center_lng`, `bbox` | Seeded with Val Thorens |
| `trips` | `id`, `resort_id`, `name`, `starts_on`, `ends_on`, `invite_code` (unique), `demo_mode` (bool), `created_by`, `created_at` | |
| `trip_members` | `trip_id`, `user_id`, `role` (`owner`/`member`), `sharing_enabled` (bool), `joined_at` | Primary key is (`trip_id`, `user_id`) |
| `member_locations` | `trip_id`, `user_id`, `lat`, `lng`, `accuracy_m`, `recorded_at` | **One row per member per trip**, overwritten on each update. No location history is kept. |
| `location_requests` | `id`, `trip_id`, `from_user`, `to_user`, `created_at`, `answered_at` | The "Where are you?" button |
| `push_subscriptions` | `id`, `user_id`, `endpoint` (unique), `p256dh`, `auth`, `created_at` | Browser push details, for notifications |

**Later, without breaking anything:** a `groups` table for friend groups that last across trips (with an optional `trips.group_id`); `lifts`/`pistes` tables, or a graph file for the route server, in version 2; `challenges`, `photos`, `likes` in version 3.

## How live location works

1. Sharing is on and the app is open, so the browser reports position changes (`expo-location`).
2. The app sends **at most one update every ~5 seconds**, or sooner if the user moved more than ~50 m (the builder tunes both numbers; the spec promises friends see you within about 10 seconds). When demo position is on (spec 1.11), the app adds the real movement to the chosen resort spot before sending. This throttle lives in `src/core` and has unit tests.
3. The app **upserts** (insert or overwrite) its own row in `member_locations` through `src/api`.
4. A database trigger broadcasts the change on the private channel for that trip (Supabase's "Broadcast from database").
5. The other members' apps, subscribed to that trip's channel, move the marker. When the app opens, it first loads all current rows for the trip, then listens for changes.
6. Each marker shows its age from `recorded_at`. Old positions fade (the builder sets the thresholds).

## "Where are you?" flow

1. Alice taps the button on Bob, which inserts a `location_requests` row.
2. **In-app alert (must have):** Bob's app, if open, shows the request (delivered by the same broadcast mechanism). If Bob's sharing is on, it sends a fresh position right away. If it's off, it asks Bob "Share your location once?" and sends one position only if he agrees.
3. **Phone notification (nice to have; build after the in-app alert):** a Supabase Edge Function sends a web push notification to Bob's saved subscriptions. This needs a "service worker" file and a web app manifest added by hand to the Expo web build. It's a known time sink, so it comes last in version 1. On iPhone it only works once the app has been added to the home screen.

## Demo mode

When `trips.demo_mode` is on, **every phone works out the same fake skiers by itself.** Each fake skier follows real Val Thorens slope lines, and its position is calculated from the trip's id and the current time. So everyone sees the same skiers in the same places, with no server, no fake accounts, and no secret keys involved. This is the agent's proposal. A separate test script that pushes fake positions through the real live-update path is a reasonable extra for testing (builder's call).

## Security

- **Row-level security (RLS) on every table, from the first migration.** RLS means Postgres itself checks every read and write against rules. For example: "you can read a `member_locations` row only if you're a member of that trip and that member has sharing on"; "you can only write your own location row."
- **The private live-update channels have their own access rule:** only members of the trip can join that trip's channel.
- **Keys:** the app uses Supabase's **publishable key**, which is safe in a browser *because* RLS is on. The **secret key** skips every rule. It never goes in app code or git, only in server and Edge Function settings and in GitHub Actions secrets. Local values live in `.env.local` (ignored by git); `.env.example` lists the names with no values.
- **Login:** email and password with **confirmation emails switched off** for the demo. Supabase's built-in email only sends to the project's own team, at 2 emails an hour (from their docs). Real confirmation emails would need a separate email-sending service, which can wait until later.

## Scaling: what makes 1 → 100K a step and not a rewrite

- **Data:** everything is scoped by `trip_id` / `resort_id`, with indexes on those columns. More users means more rows, not new tables.
- **Database:** Postgres handles 100K users easily. Growing means a bigger Supabase plan. The database itself can move to another host, but the access rules use Supabase's login functions (`auth.uid()`), and login and live updates are Supabase services. Leaving Supabase means replacing those too, and keeping every backend call inside `src/api` is what keeps that change to one folder.
- **Live updates:** from Supabase's docs, the free plan allows 200 connections at once and 100 messages a second; Pro allows 500 and 500; 10,000 connections only comes with Pro *without a spend cap* and higher plans. **Each update counts once when sent, plus once for every member who receives it.** So a trip of N people, each updating every T seconds, costs about N×N÷T messages a second. 5 friends every 5 s is about 5 a second, which is nothing. 30 classmates in one trip every 10 s is about 90 a second, which is close to the free limit. This is why trips are the unit of a channel, and why the throttle in step 2 exists. **The honest limit:** location is the one part that gets heavy. If thousands of people share at once, we'd batch updates or move location to its own service. This design keeps that change inside `src/api` and the location tables.
- **Phone apps:** the code is already React Native, and the map is a DOM component Expo can embed. Going native means a "development build" for location while the phone is locked, not a rewrite.
- **What we deliberately don't build:** microservices, Kubernetes, our own login system.

## Environments

- **Local:** each developer runs the Supabase stack locally with the Supabase CLI (it uses Docker) and applies `supabase/migrations`. Nobody experiments on the shared database.
- **Hosted (shared, used for the demo):** one Supabase project. **Schema changes only happen through migration files merged to `main`, never by clicking in the dashboard.** That's how two people stay in sync.
- **Free-plan catch:** Supabase pauses a free project after about a week with little activity (from their docs). Use it in the week before the demo, or restore it from the dashboard.

## Decisions so far

| Date | Decision | Why | Basis | Decided by |
|---|---|---|---|---|
| 2026-12-14 | React Native + Expo, web first | Future phone app without a rewrite | Team preference | Avraham (with partner) |
| 2026-12-14 | Location only while the app is open, plus workarounds | Browsers can't read location from a locked phone | Browser behaviour; Expo docs | Avraham accepted |
| 2026-12-14 | Supabase now, our own route server in version 2 | Time, graded frontend, gradual backend learning | Comparison above | Avraham accepted the recommendation |
| 2026-12-14 | Feature order: find each other → directions → challenges | Directions matter more than challenges | Avraham | Avraham |
| 2026-12-14 | First commit straight to `main`; Pull Requests after that | An empty repo has no branch to open a PR against | Avraham's instruction | Avraham |
| 2026-12-14 | TypeScript, Broadcast for live updates, MapLibre in a DOM component, demo mode calculated on each phone, demo position, the consent prompt for "Where are you?" | Reasons in the tables above and in [open-questions.md](open-questions.md) | Docs + agent judgement + independent review | **Agent's proposal; open to change** |

## Left to the builder

Map-tile provider, web host, throttle numbers, marker-fade thresholds, how long "keep screen on" lasts, how many days after a trip positions are deleted, state-management library, UI component styling, the exact SQL for the access rules (they must match the rules described above).
