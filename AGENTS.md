# Rules for AI agents (and people)

A website that helps a ski group find each other. Expo (React Native, web first), TypeScript, Supabase.

## Read first

| For                                          | Read                     |
| -------------------------------------------- | ------------------------ |
| What the app does                            | `docs/spec.md`           |
| How it's built, and why                      | `docs/architecture.md`   |
| Every public endpoint and who may call it    | `docs/api.md`            |
| How to run it and prove a feature works      | `docs/app-guide.md`      |
| How we work: issues, branches, Pull Requests | `docs/workflow.md`       |
| What isn't decided yet                       | `docs/open-questions.md` |

## Where code goes

- `src/app/`: routes only. A route file puts features on a screen and holds no logic.
- `src/features/<name>/`: the screens' parts and hooks for one feature.
- `src/components/`: shared UI pieces, once two features need one.
- `src/theme/`: colours, text sizes and spacing. Screens never write their own colour values.
- `src/core/`: plain TypeScript rules and calculations. No React, Expo or backend code.
- `src/api/`: the only door to the backend. `ports.ts` says what the app needs, in the app's words. `supabase/` is one way to provide it. No Supabase type leaves this folder.

ESLint enforces these walls. Don't silence it. Fix the import.

## Rules

- Never push to `main`. One issue, one branch, one small Pull Request.
- Run `npm run check` before every commit. If the database changed, run `npm run db:test` too.
- Database changes are files in `supabase/migrations/`. Never edit a migration that is on `main`. Add a new one, then run `npm run db:types`.
- **Everything in the `public` database schema can be called by anyone, without our app.** Every new table gets row-level security and the smallest grant in the same migration, a line in `docs/api.md`, and tests as a member, a stranger and someone not signed in.
- Privileged functions (`security definer`) live in the `private` schema and set `search_path = ''`.
- Never put a location in a live message or a log.
- Never commit keys or passwords. This repo is public.
- Save every check of a finished feature as a test that can run again on the same data. A flow through several screens goes in `e2e/`.
- Write the test first for `src/core` and for access rules.
- Expo changes every version. Check the docs for the version in `package.json`, and add packages with `npx expo install`.
- Update the docs in the same Pull Request as the fact that changed.
