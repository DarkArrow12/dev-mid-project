# App guide: run it, and prove that it works

For anyone, person or AI agent, who has never seen this app. If this guide and the app disagree, find out which one is wrong before you change either.

## Start

From an empty state, in the project folder:

1. `npm install`
2. `npm run setup`. It ends with "Ready."
3. `npm start`

**The app is usable when** http://localhost:8081 shows "Connected to the server". The page alone isn't enough, because it also opens when the database is down.

**Stop:** press Ctrl+C in the terminal with the app, then `npm run db:stop`. Your data stays.

**Two copies at once:** the app can run twice on different ports (`npm start -- --port 8082`), but both use the same database. A second database on one computer isn't supported, because the ports are fixed in `supabase/config.jsonc`.

## Quick check

`npx supabase status` lists the local addresses, all starting with `http://127.0.0.1`. If an address points anywhere else, stop: that isn't your test database.

## Look at the data

Open http://127.0.0.1:54323 (Supabase Studio). Look, but don't change tables there. Changes go in migration files.

## Clean up

`npm run db:reset` deletes the local data and rebuilds the database from the migration files.

## Features

### Connect to the server

**How a user gets there:** opens the app.
**Needs first:** nothing, no login.
**Steps:** open http://localhost:8081. "Connected to the server" appears.
**When it fails:** run `npm run db:stop` and reload. "We can't reach the server right now." and a "Try again" button appear. Run `npm run setup`, then press "Try again". The connected text comes back.
**Proof:** in the browser's network tab, `server_time` answers 200 with the time.
**Traps:** "misconfigured" in the browser console means the settings are missing: run `npm run setup` and restart. Settings are read when the app starts. If you ran `npm run setup` while the app was running for the first time, restart `npm start`.
