# Swol v2 TODO

## Smaller tasks

- [ ] Write a short overview of each part of the system (web, API, database, Supabase auth, Render) and how they connect.
- [ ] Dashboard: move "Recent milestones" up, right under the current session card and above the week. Goals keep their own card below.
- [ ] Add an exercise from the exercises page. Today the only way is "+ New exercise" inside the milestone or goal form, and the empty state says so. Put a "New exercise" button in the page header that opens `NewExerciseForm` in a `FormSheet`, and change the empty-state copy.

- [ ] Move the SBD and weightlifting totals (`TotalsSection`) off the milestones page. Decide where they go: the stats page or their own page.

## Repo settings

- [ ] Repo description and website link. Both are empty.

## Recaps

- [ ] Monthly and yearly recap: visits, streaks, milestones and PRs, goals hit, and total changes for the period.
- [ ] Maybe: an LLM-written summary of the recap or of any date range. Decide on the provider, what data gets sent, and the cost per summary before building it.

## Navigation

The mobile header has three icon buttons (Exercises, Achievements, Account), and Stats is only reachable from the sessions page.

- Replace them with one "More" menu button in the mobile header. It lists Exercises, Stats, Achievements and Account, with the current page marked.
- Add Stats (`/sessions/stats`) to `utilityItems` so the desktop sidebar gets it too.
- Needs the neobrutalism `dropdown-menu` primitive.

## Milestones

### Cramped rows

A row with RPE and a note squeezes the lift, PR badge, date and note next to two icon buttons.

- Lift and PR badge on the first line, date and RPE on the second, note below at full width.
- Move edit and delete into one "⋯" menu (same `dropdown-menu` as above) so the text gets the row's width.
- Check at 375px with a long note, RPE 9.5 and a PR badge.

### Page with 10+ exercises

Every base exercise gets a card with every milestone under it, so the page turns into a long scroll.

- Make the page an index: one compact row per base exercise with the best lift, milestone count and last date. The row links to the exercise page, which already shows the full history.
- Sort by most recent milestone. Add a search box that filters by exercise name.
- "Log milestone" stays at the top.

### Exercise picker order

- In the milestone and goal forms, show a "Most used" group first (top 5 by milestone count), then every exercise A–Z. The editing milestone's own exercise stays selectable as it is now.
- Counting goes in `src/lib/exercises.ts` next to `exerciseUsage`, with tests for ties and no history.

## Exercises

### Machine or free weights

- Add `equipment` to `swol.exercises`: a Postgres enum `swol.equipment` with `machine` and `free_weight`, nullable for "not set".
- Migration tags the default exercises. Users set it on their own exercises in the new and edit forms.
- Show it as a badge on exercise rows, and add a filter (All · Free weights · Machine) to the exercises page.

## Auth

### Email code login

Replace email/password and Google with a 6-digit emailed code, the same setup as pouch and cubby. The Resend and Supabase setup is already done for the shared project (see `docs/specs/email-login.md` in pouch).

- Swol has no anonymous users, so it's one path: `signInWithOtp({ email })` creates the account or logs in, then `verifyOtp({ email, token, type: 'email' })`.
- `/login` asks for the email, then the code (`autocomplete="one-time-code"`, numeric keyboard), with "Send again" after 60 s and "Use a different email". `/signup`, `/forgot-password` and `/reset-password` redirect to `/login`.
- Remove `AuthForm`'s password fields, `ForgotPasswordForm`, `ResetPasswordForm`, `ExpiredResetLink` and the Google button and logo.
- Existing users keep their account: Supabase matches by email, so a code to a password or Google user's email logs into the same user ID. Test this with a Google-only account before removing the Google button. If it doesn't hold, fixing Google login is still needed.
- Turn off the email/password and Google providers in Supabase only after all three apps stop using them.

## API database role

Connect the API as a `swol_api` login that owns the `swol` schema and nothing else, like `pouch_api`.

- `api/sql/api-role.sql` creates the role and hands it every `swol` table, including the v1 tables (`swol.gym_checkin`) the API still reads. Safe to run again.
- Migrations that add a foreign key to `auth.users` run as `postgres`, then rerun `api-role.sql`.
- Point `DATABASE_URL` at `swol_api.<project-ref>` on the session pooler (port 5432), locally and on Render.
- CI migrations job: set up the role like Supabase does and check every `swol` table belongs to `swol_api` and is closed to `anon` and `authenticated`.
- README gets the one-time setup steps.

## Marketing pages

Get the landing page ready to share.

- Decide what the landing page says: what swol tracks (check-ins, milestones, goals, achievements) and who it's for.
- Real screenshots of the dashboard, milestones and stats.
- Open Graph image and title so links preview well.
- Login is the only call to action.

## Programs

Tag each visit with the program week and day it covered (e.g. 11/23 was Week 2 · Day 2), and build programs in the app instead of a Google Doc.

### Data

- `training_programs` table (v1 already owns `programs`): `id`, `user_id`, `name`, `weeks`, `days_per_week`, timestamps. Owner-only RLS. The builder's data lives in `plan jsonb`.
- `weeks` and `days_per_week` are real columns so the API can reject an out-of-range week or day and roll the last day over to next week's Day 1.
- `plan` is JSON that only the builder reads, so its shape can change without migrations. The API only checks that it's valid, under a size cap, and that `schedule` has `weeks` rows of `days_per_week` entries.
- No active-program setting: suggestions follow the program on the last tagged visit, or the newest program if nothing is tagged.
- `workout_sessions` has `program_id`, `program_week` and `program_day`. A tag needs all three, and the API checks week and day against the program. Deleting a program keeps the week and day on old visits.

Workout JSON shape:

```json
{
  "notes": "Rest 2–3 min on main lifts, 60–90 s on accessories.",
  "progression": [
    {
      "week": 1,
      "topSet": "10RM",
      "backOff": "3 × 6-8 @ 75%",
      "focus": "Hypertrophy"
    }
  ],
  "workouts": [
    {
      "id": "w5",
      "name": "Heavy Bench & Posterior Chain",
      "exercises": [
        {
          "exerciseId": "<id>",
          "name": "Bench Press",
          "prescription": "1 × RM + 3 back-offs",
          "mainLift": true
        }
      ]
    }
  ],
  "schedule": [
    ["w1", "w2", "w3"],
    ["w4", "w5", "w6"]
  ]
}
```

- `schedule[week - 1][day - 1]` is that day's workout. One row per week, so a deload week is just a different row.
- Prescriptions are free text ("3 × 8-12", "5 × 30 m").

### Flow

- `/programs`: describe a program and Claude writes it. `/programs/<id>` shows it read-only; ask Claude for changes, then save or discard them.
- Check-in card: "Next: Week 2 · Day 2 — Heavy Bench & Posterior Chain", pre-filled and editable. "Next" is the slot after the last tagged visit.
- Session page: show and edit the week and day, and list that day's workout.
- History tiles: show "W2 · D2" on tagged visits.

### Steps

- [x] Programs (name, weeks, days per week) at `/programs`, and visits tagged with a program week and day. Check-in suggests the next day.
- [x] Claude writes programs: describe one on `/programs`, then ask for changes on `/programs/<id>`. Changes stay unsaved until you save them. Claude only uses exercises from your list. Saved as `training_programs.plan`.
- [x] Check-in shows the day's workout; the session page lists its exercises.
