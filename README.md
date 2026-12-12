# Swol

A personal gym tracker. You log each visit, either as a one-tap check-in or as a timed session. You also record lifts as milestones, set goals and watch your totals and streaks grow.

The app lives in [`v2/`](v2/README.md): a Go API and a React single-page app, using Supabase for auth and Postgres. See its README for setup, checks, migrations and deploys.

## Repo

- `v2/`: the app. `v2/TODO.md` has planned work.
- `render.yaml`: Render blueprint for the API and the static web app.
- `.github/workflows/v2-ci.yml`: runs on every pull request and on pushes to `main`. It checks API format, vet, tests, generated code and build; runs the migrations up, down and back up; and checks web format, lint, types, build and audit.
- `.github/dependabot.yml`: weekly grouped updates for Go, npm and GitHub Actions. Minor and patch updates merge on their own once CI passes.

Changes land on `main` through pull requests. `main` requires the `v2 CI passed` check.
