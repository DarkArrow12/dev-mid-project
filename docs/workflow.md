# How we work together

**Status:** draft, written 2026-12-14. Two developers, one GitHub repo, AI agents on both sides.

## In short

- `main` always works. **Nobody pushes to `main` directly** (except the very first commit, made before anything existed).
- Every piece of work starts as a **GitHub Issue**, gets its own **branch**, and lands through a **Pull Request (PR)** that the *other* person reviews.
- **CI** (automatic checks on GitHub) must be green before merging.
- Docs are updated **in the same PR** as the code they describe.
- AI agents follow the shared rules in `AGENTS.md`. Personal preferences stay out of the repo.

## The flow for one piece of work

1. **Issue.** Write what it is, and how we'll know it's done (copy the "Done when" line from [spec.md](spec.md) when one exists). Put it on the project board.
2. **Assign yourself** and move it to *In progress*. One person per issue.
3. **Branch** from an up-to-date `main`: `feat/12-join-trip`, `fix/31-marker-flicker`, `docs/40-readme-setup` (type / issue number / short name).
4. **Commit** in small steps with clear messages: `feat: join a trip with an invite code`, `fix: ...`, `docs: ...`, `test: ...`, `chore: ...`. (This style is called "Conventional Commits". It makes the history easy to scan.)
5. **Open a PR** early. Mark it as a draft if it isn't ready. The PR description says what changed, how you tested it, and screenshots for UI changes.
6. **CI runs** (see below). Fix anything red.
7. **Review:** the other person reviews it, runs the branch on their own computer, and either approves or asks for changes.
8. **Squash-merge** into `main`. All of the PR's commits become one clean commit on `main`. Delete the branch.
9. Move the issue to *Done*. Closing keywords in the PR (`Closes #12`) do this automatically.

**Keep PRs small:** about one screen or one feature slice, reviewable in 15 minutes. A big PR gets a shallow review.

**Staying in sync:** pull `main` at least daily and merge it into your branch. Conflicts are cheapest when they're small.

## Splitting the work

Split **by feature, not by frontend vs backend.** Whoever takes "join a trip" builds its screen, its `src/api` function, and its migration. Why: the frontend is what's graded, so both of us need visible frontend work; it also means fewer conflicts (different features touch different files); and each of us understands the whole stack.

**Shared foundations come first, as small PRs reviewed by both:** the project scaffold, the Supabase client in `src/api`, the first migration, the map component. After that, features can run in parallel.

## Project board

The GitHub Projects board has these columns: **Backlog → Ready → In progress → In review → Done.** Labels mark the version (`v1`, `v2`, `v3`) and the type (`feature`, `bug`, `docs`, `chore`). Version 1 issues come before anything else.

## Branch protection on `main` (set up once in GitHub settings)

- Require a Pull Request before merging, with **1 approval**. So nobody merges their own work unreviewed, which is the point.
- Require CI checks to pass.
- Don't allow force pushes or deletion.

## CI/CD

**CI (continuous integration), on every PR:** GitHub Actions runs two jobs at the same time:
1. **App checks:** `npm run check`, the same command you run yourself. Format, lint, types, unit tests, web build.
2. **Database checks:** builds an empty database from all migration files, runs the access tests, checks that the generated types match, and uses the whole app in a real browser.

**CD (continuous deployment):** none in the MVP, because everything runs on our own computers. When we host the app, every PR gets a preview link and merging to `main` updates the shared demo.

## Tests are written once and kept

Every check of a finished feature is saved in the repo and runs again on every PR. Nobody has to test the log-in by hand because someone changed the map.

| Where | What it proves | Run it |
|---|---|---|
| `src/**/*.test.ts(x)` | Rules, and screens with a pretend backend | `npm test` |
| `supabase/tests/` | Who may read and change what | `npm run db:test` |
| `src/api/**/*.integration.test.ts` | Our code with the real local backend | `npm run test:integration` |
| `e2e/` | The whole app, used like a person would | `npm run test:e2e` |

- A test makes its own data, such as a new account with a random email. So it can run again and again, in any order, on the same database.
- Found a bug? First save a test that fails because of it, then fix it.
- Change a test only when the feature itself is meant to change, and say so in the PR.

## Database changes

- **Every database change is a migration file** in `supabase/migrations/`, reviewed in a PR like any code.
- **Never change the shared (hosted) database by clicking in the dashboard.** If you do, your partner's local copy and the files in git no longer match reality, and nobody knows why things broke.
- After a migration PR merges, the hosted database is updated from the files: one agreed person does it by hand at first, and later CI can do it.

## Secrets

- `.env.local` holds your local keys and is **ignored by git**. `.env.example` lists the variable names with empty values, and it *is* committed.
- **This repo is public.** Anything pushed can be read by anyone, forever (deleting it later doesn't remove it from git history). The Supabase **secret key** never goes in a file in this repo. It lives in GitHub Actions secrets and the hosting service's settings.
- Before every commit, glance at `git status` and the diff.

## AI agents: shared rules vs personal ones

Both of us work with AI agents (Claude Code, Codex, Cursor, …). Two agents with different rules would write code in two styles, and the docs would drift. So:

| Where | What goes there | Committed? |
|---|---|---|
| `AGENTS.md` (repo root) | **Shared project rules for every agent:** read the docs map first, follow this workflow, never push to `main`, never commit secrets, put database changes only in migrations, keep `src/api` as the only door to the backend, update docs in the same PR | Yes |
| `CLAUDE.md` (repo root) | One line, `@AGENTS.md`, so Claude Code loads the same rules | Yes |
| `CLAUDE.local.md`, your `~/.claude/`, your Codex/Cursor personal settings | **Personal:** how you like things explained, your learning goals, your own memory notes | **No** (`CLAUDE.local.md` is in `.gitignore`) |

**Rule of thumb:** if it's about *the project*, it's shared. If it's about *you*, it's personal.

### Docs map: which file owns which fact

Each fact lives in exactly one place; other files link to it instead of copying it.

| File | Owns |
|---|---|
| [spec.md](spec.md) | What the app does: features and priorities |
| [open-questions.md](open-questions.md) | What's still undecided: open questions, assumptions, the agent's unconfirmed proposals, known risks |
| [architecture.md](architecture.md) | How it's built: stack, structure, data model, decisions |
| [workflow.md](workflow.md) (this file) | How we work: git, PRs, CI, agents |
| `README.md` | What this is and how to run it |
| `AGENTS.md` | Rules for AI agents |

When a PR changes a fact, it updates the owning file. The PR template has a checkbox for this.

## Definition of done (for any issue)

- It does what the issue's "Done when" says, **checked in a real browser** (a phone for anything about location or the map).
- CI is green.
- Reviewed and approved by the other person.
- Docs updated if a fact changed.
- **Both of us could explain how it works.** If only the author (or only their agent) understands it, it isn't done.

## Talking to each other

- Decisions about the product go in an issue comment or a PR, not only in chat, so there's a record.
- A short sync at the start of each week: what got done, what's next, what's blocked.
- The second half of each group meeting is project time. Use it for reviews, merging, and anything that needs both of us.
