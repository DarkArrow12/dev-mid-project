# Open questions, assumptions and proposals

**Updated:** 2026-12-14. This file owns everything still undecided. When an item is settled, move it into the doc that owns the answer ([spec.md](spec.md) for what the app does, [architecture.md](architecture.md) for how it's built) and delete it here. Git history keeps the record.

## 1. Open questions (need an answer from people, most important first)

| # | Question | Who answers | Why it matters |
|---|---|---|---|
| 1 | **Does React Native in the browser count as "frontend" for the grade? And does the course expect backend code of our own?** | Instructor | If React Native doesn't count, we move to plain React (HTML and CSS) and the plan changes a lot. If our own server code is required, the route server moves from a version 2 stretch to a must, and gets scheduled earlier. |
| 2 | **What does the demo look like?** Live or recorded? How long? Will classmates join the trip from their own phones? | Team (+ instructor) | Large trips multiply live-update traffic: with 30 people in one trip, each sending every 10 seconds, it's about 90 messages a second, close to the free plan's limit of 100 (see architecture.md, "Scaling"). It also decides how much demo position and demo mode need to do. |
| 3 | **How many hours a week can each of us put in?** | Both of us | It decides whether version 2 (directions) makes it into the demo. The default until we know: plan version 1 fully, and treat version 2 as a stretch goal. |
| 4 | **Version 3 challenges:** between friend groups at the same resort (the voice note suggests this), or inside one group? | Team | It changes the data model for challenges. It only matters if we get to version 3. |
| 5 | **App name.** | Team | "Ski group app" is a placeholder. |

## 2. Assumptions (treated as true until someone says otherwise)

1. **The course accepts React Native in the browser.** Not confirmed yet; see question 1.
2. **The demo runs in a classroom,** so demo position (1.11) and simulated skiers (1.10) are acceptable stand-ins for a real mountain.
3. **Docs and code are in English.**
4. **Val Thorens is the only resort needed** for the demo. The data model supports many resorts.
5. **Email and password login without confirmation emails is fine for the demo.** The hosted backend's (Supabase's) built-in email only sends to the project's own team, at 2 emails an hour (from their docs). Real confirmation emails would need a separate email service.
6. **The friend who suggested the idea doesn't expect to control what we build.**
7. **The Supabase free plan is enough for the demo:** 200 connections and 100 messages a second. That holds for small trips (see question 2).
8. **OpenStreetMap's Val Thorens data is good enough.** We checked 55 real lifts and 779 slope sections on 2026-12-14. How well they connect for routing is still unchecked.

## 3. Proposals made by the agent (in the docs, but nobody has agreed to them yet)

Each one is written into the docs as the current plan. Say so if you disagree.

| Proposal | Where | Why |
|---|---|---|
| "Where are you?" on a friend whose sharing is **off** asks them "Share your location once?" and sends a single position only if they say yes | spec 1.8 | Keeps the privacy rule "nothing is sent while sharing is off" without making the button useless |
| The phone-notification part of 1.8 is a stretch goal that doesn't block version 2 | spec 1.8 | Web push in an Expo web build needs hand-written files and only works on iPhone after home-screen install. It's a known time sink. |
| **Demo position (1.11):** tap a spot at the resort; your real movement is added from there | spec 1.11 | Without it, real phones in a classroom are off the map or frozen |
| Fake skiers in demo mode are display only, not trip members | spec 1.10 | Keeps fake data out of the real tables and access rules |
| Demo mode is calculated on each phone (from the trip id and the current time) | architecture | No server, no fake accounts, no secret keys |
| Privacy: sharing is off by default, only the last position is kept, positions are deleted a few days after the trip | spec, "Privacy rules" | Protects users; avoids storing location history we don't need |
| TypeScript | architecture | Catches mismatches between screens and the database |
| Live updates via Supabase Broadcast on a private channel per trip | architecture | Supabase's docs recommend it for scale and security |
| Map drawn with MapLibre GL JS inside an Expo DOM component | architecture | Works in the browser now; Expo can embed it in the phone app later. **Needs a small trial first.** |
| Location throttle of about 5 seconds, or about 50 m of movement | architecture | Meets "visible within about 10 seconds" while keeping message counts low |

## 4. Known risks

| Risk | What we do about it |
|---|---|
| **Version 2 data cleanup.** Slope direction comes only from how slopes are drawn (downhill), and slope ends often don't touch lift stations | Build a small trial of the network early in version 2, before promising directions in the demo |
| **The free Supabase project pauses** after about a week with little activity | Use it in the week before the demo; we know how to restore it from the dashboard |
| **Web push on iPhone** only works after home-screen install | The in-app alert is the required path; push is a stretch goal |
| **Expo DOM component for the map** is a newer feature we haven't tried | Run a small trial in the first week; fallback is a web-only map file (`Map.web.tsx`) |
| **Leaving Supabase is harder than "it's just Postgres."** Login, the access rules (they use Supabase's `auth.uid()`) and live updates are Supabase-specific | Keep all backend calls in `src/api`, so a move touches one folder. Not a problem for this project. |
| **Six weeks, unknown hours** | Version 1 first, cut from the bottom |
