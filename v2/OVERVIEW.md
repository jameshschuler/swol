# How swol fits together

Five pieces: a static web app, a Go API, a Postgres database, Supabase Auth and Render. The browser talks to Supabase only for its session: signing in, refreshing the token and reading it. Everything else goes through the API.

```
browser ──session (sign in, refresh)──▶ Supabase Auth
   │                                        ▲
   │ HTTPS + Bearer token                   │ "who is this token?"
   ▼                                        │
Go API on Render ───────────────────────────┘
   │
   │ pgx (DATABASE_URL)
   ▼
Supabase Postgres, swol schema
```

## Web

`web/` is a TanStack Start app built in SPA mode, so it compiles to plain files with no server of its own. TanStack Router handles pages. TanStack Query caches the API data. Each page loads what it needs in its route loader, so it shows one loading state and one error state.

Most of the product logic runs here, not in the API. Streaks, stats, achievements, totals, estimated 1-rep maxes and the recaps are pure functions in `web/src/lib/` worked out from the raw lists the API returns. The API stores and returns records. The browser decides what they mean.

All calls go through `web/src/lib/api.ts`. It adds the Supabase access token as a `Bearer` header and sends the request to `VITE_API_URL/api/v1/...`.

## Supabase Auth

People sign in with a 6-digit code sent to their email (`signInWithOtp`, then `verifyOtp`). The Supabase JS client keeps the session in the browser and refreshes it. The `_app` layout route sends anyone without a session to `/login`.

The API never checks JWTs itself. Its middleware in `api/internal/auth` passes the token to Supabase's `/auth/v1/user` endpoint through `auth-go`. If Supabase accepts it, the user's ID and email go into the request context. Any failure returns 401, including Supabase being down or unreachable, so a burst of 401s can mean an outage rather than bad tokens. This costs one round trip per request, but there's no signing key to manage and a revoked session stops working right away.

The Supabase project is shared with other apps (pouch, cubby). That's why the email/password and Google providers stay on for now.

## API

`api/` is a chi router with one public route, `GET /api/health`. Everything under `/api/v1` sits behind the auth middleware. Handlers in `internal/httpapi` read the user from the context and call sqlc-generated queries in `internal/db`. Every query filters by `user_id`, so one user can't read another's rows. Exercises are the exception: rows with a null `user_id` are the shared catalog, and every user can read them.

CORS only allows the origins in `ALLOWED_ORIGINS`. It falls back to `http://localhost:3000` when unset, so production must set it to the web app's URL or every browser request fails CORS.

`internal/programai` is the one outside call besides Supabase. When `FEATURE_PROGRAM_DRAFTING` is on, it asks Claude to draft or revise a training program.

## Database

Postgres is the Supabase project's database. v2 lives in the `swol` schema next to v1's tables. v1's app is gone, but the API still reads `swol.gym_checkin` so old check-ins count as visits.

The API connects straight to Postgres with pgx, using the role in `DATABASE_URL`. It doesn't go through Supabase's Data API. That role must own the tables or bypass row level security, because a direct connection has no Supabase user, so the policies would hide every row.

The policies are still on for every v2 table, which keeps the Data API safe even though the app doesn't use it. They let a signed-in user reach their own rows, plus read the shared exercises.

Migrations are SQL files in `api/migrations`, run by goose and tracked in `swol.swol_migrations`. They're embedded in the `migrate` binary. sqlc reads the same migrations, plus a stub of v1's `gym_checkin` table in `api/internal/db/schema`, to generate the Go query code. The migrations never create that table, so keep the stub.

## Render

`render.yaml` at the repo root defines two services, both deployed from `main`:

- **swol-api**, a Go web service. It builds `bin/server` and `bin/migrate`, runs `migrate up` and then starts the server. Render checks `/api/health`.
- **swol-web**, a static site. It runs `npm run build`, serves `dist/client`, and rewrites every path to the SPA shell so deep links work. Hashed assets are cached for a year.

The web app's `VITE_*` values are baked in at build time, so changing them means a new deploy. The API reads its settings at startup.
