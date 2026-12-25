# App guide: run it, and prove that it works

For anyone, person or AI agent, who has never seen this app. If this guide and the app disagree, find out which one is wrong before you change either.

## Start

From an empty state, in the project folder:

1. `npm install`
2. `npm run setup`. It ends with "Ready."
3. `npm start`

**The app is usable when** http://localhost:8081 shows the log-in page **and** `npm run test:integration` passes. The page alone isn't enough, because it also opens when the database is down.

**Stop:** press Ctrl+C in the terminal with the app, then `npm run db:stop`. Your data stays.

**Two copies at once:** the app can run twice on different ports (`npm start -- --port 8082`), but both use the same database. A second database on one computer isn't supported, because the ports are fixed in `supabase/config.jsonc`.

## Quick check

`npx supabase status` lists the local addresses, all starting with `http://127.0.0.1`. If an address points anywhere else, stop: that isn't your test database.

## Look at the data

Open http://127.0.0.1:54323 (Supabase Studio). Look, but don't change tables there. Changes go in migration files.

## Clean up

`npm run db:reset` deletes the local data and rebuilds the database from the migration files.

## Features

### Sign up and log in

**How a user gets there:** opens the app while logged out. "Create an account" leads to sign-up, "Log in" leads back. `/sign-up` and `/log-in` work as links too.
**Needs first:** nothing. Use an address that ends in `@example.com` and a password of 8 or more characters. No email is sent.
**Steps:** fill in a display name, email and password, and press "Create account". "Hi, <name>" appears. Reload: you're still logged in.
**When it fails:** press the button with empty fields. Each field says what's missing, and the first one gets the focus. Log in with a wrong password: "This email and password don't match", and the email stays typed.
**Proof:** log in with the same account in a private window. The same name appears.
**Traps:** two tabs of one browser share one login. To be two people at once, use a private window or a second browser.

### Change your name and log out

**How a user gets there:** "Profile" on the home page, or `/profile`. While logged out, `/profile` leads to the log-in page.
**Needs first:** an account.
**Steps:** change the display name and press "Save name". Go back to home: the new name is there. Press "Log out" on the profile page.
**When it fails:** run `npm run db:stop`, change the name and save. A message says the server can't be reached, and the typed name stays. Run `npm run setup` and save again.
**Proof:** log in from a private window and read the name there. After logging out in one tab, the other tab shows the log-in page too.
**Traps:** "The app can't start" means the settings are missing: run `npm run setup`, then restart `npm start`.
