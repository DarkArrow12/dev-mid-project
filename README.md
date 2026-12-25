# Ski group app (working name)

A website that helps a group of friends find each other at a ski resort they don't know: see each other on the resort map, get lift-and-slope directions to a friend, and (later) compete in photo challenges.

It's built with React Native (Expo) and runs in the browser first, with Supabase as the backend. It's built so that it can become a real phone app, and handle many more users, without a rewrite.

**Status:** you can create an account, log in and change your name. Next: trips.

![The log-in, sign-up, home and profile pages](docs/screenshots/accounts.png) **Deadline:** 2027-01-25 (mid project of our dev learning group).

## Docs

| Read this | For |
|---|---|
| [docs/spec.md](docs/spec.md) | What the app does, feature priorities |
| [docs/open-questions.md](docs/open-questions.md) | What's still undecided: open questions, assumptions, risks |
| [docs/architecture.md](docs/architecture.md) | Tech stack and why, diagrams, folder structure, data model, scaling plan |
| [docs/api.md](docs/api.md) | Every public endpoint: why it exists and who may call it |
| [docs/app-guide.md](docs/app-guide.md) | How to run the app and prove that each feature works |
| [docs/workflow.md](docs/workflow.md) | How we work together: issues, branches, Pull Requests, CI, AI agents |

## Running it

You need [Node.js](https://nodejs.org) 22 (22.13 or newer, the version our checks use), 24 (24.3 or newer) or 26, and [Docker](https://docs.docker.com/get-docker/) 28 or newer, with Docker running.

```bash
npm install
npm run setup    # starts your own database in Docker and writes .env.local
npm start        # opens the app on http://localhost:8081
```

The first `setup` downloads a few GB. Your database is only on your computer: your teammate has their own, and nobody else on the Wi-Fi can reach yours.

| Command | What it does |
|---|---|
| `npm run check` | App checks: format, lint, types, unit tests, web build |
| `npm run db:test` | Tests who can see and do what in the database |
| `npm run test:integration` | Tests the app's own code against your running database |
| `npm run test:e2e` | Uses the whole app in a real browser. The first time, run `npx playwright install chromium` |
| `npm run db:reset` | **Deletes your local data** and rebuilds the database from the migration files |
| `npm run db:types` | Updates the TypeScript types after a database change |
| `npm run db:types -- --check` | Checks that those types are up to date, without changing them |
| `npm run db:stop` | Stops the database and keeps its data |

A Pull Request must pass all of these except `db:reset`, `db:types` and `db:stop`. GitHub runs them by itself.

## Map data

Lift and slope data comes from [OpenSkiData](https://openskidata.org), © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, available under the Open Database License.
