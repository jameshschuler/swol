# Swol v2

A Go API and a TanStack Start single-page app on Supabase. You log gym visits (a quick check-in or a timed session), milestones and goals, and earn achievements along the way.

## Layout

- `api/`: Go API (chi, pgx, sqlc). Supabase validates auth tokens through `auth-go`. Goose migrations are in `api/migrations`. `internal/programai` asks Claude (Opus 5.5) to write and revise training programs.
- `web/`: TanStack Start in SPA mode, with TanStack Query, neobrutalism components on Base UI, and Lucide icons.
- `supabase/`: Supabase CLI config for running a local stack. Migrations don't live here (see Database below).
- `OVERVIEW.md`: how the web app, API, database, Supabase Auth and Render connect.
- `TODO.md`: planned work.
- `../render.yaml`: Render blueprint for the API web service and the static site.

## Setup

Needs Go, Node and npm.

```sh
cp api/.env.example api/.env   # DATABASE_URL, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY
cp web/.env.example web/.env   # VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_API_URL
npm install && npm --prefix web install
npm run dev                    # api on :8080 (reloads with air), web on :3000
```

The API also reads `PORT` (default `8080`), `ALLOWED_ORIGINS` (a comma-separated list, default `http://localhost:3000`), `FEATURE_PROGRAM_DRAFTING` and `ANTHROPIC_API_KEY`. Set `FEATURE_PROGRAM_DRAFTING=true` to let Claude write and revise programs; it needs the key and the API won't start without it. With the flag off, programs are created by name, weeks and days per week.

## Checks

These are the same checks CI runs on every pull request.

```sh
# web/
npm run format:check
npm run lint
npm run typecheck
npm test

# api/
gofmt -l .
go vet ./...
go test ./...
```

## Database

v2 shares the Supabase project and the `swol` schema with v1. v1's app code is gone from this repo, but its tables are still live: the API reads `swol.gym_checkin` so old check-ins show up in history. New tables must not reuse v1 names (`activity`, `gym_checkin`, `user_profile`, `programs`).

Migrations live in `api/migrations` and run with [goose](https://github.com/pressly/goose), tracked in `swol.swol_migrations`. Don't use `supabase db push` or `supabase migration repair`. The project's shared `supabase_migrations` history belongs to other apps.

```sh
npm run migrate                # apply pending migrations (uses api/.env DATABASE_URL)
npm run migrate -- status
npm run migrate -- down        # roll back the latest migration
npm run generate               # regenerate sqlc code after schema or query changes
```

The sqlc output in `api/internal/db/` and `web/src/routeTree.gen.ts` are generated. Change the SQL or the routes and rerun the generator rather than editing them.

## Deploy

Render deploys from `main` using `../render.yaml`. The API runs `migrate up` before it starts on each deploy. The web app is built to `dist/client` and served as a static site that rewrites every path to the SPA shell.
