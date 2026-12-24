# Swol v2 TODO

## Smaller tasks

- [x] Write a short overview of each part of the system (web, API, database, Supabase auth, Render) and how they connect. See `OVERVIEW.md`.
- [x] Dashboard: move "Recent milestones" up, right under the current session card and above the week. Goals keep their own card below.
- [x] Add an exercise from the exercises page. Today the only way is "+ New exercise" inside the milestone or goal form, and the empty state says so. Put a "New exercise" button in the page header that opens `NewExerciseForm` in a `FormSheet`, and change the empty-state copy.

- [x] Move the SBD and weightlifting totals (`TotalsSection`) off the milestones page, to the bottom of the stats page.

- [ ] Move fully to TypeScript 7 once typescript-eslint supports it. Today `typescript` stays on 6.0 for lint and the editor, and `npm run typecheck` uses TypeScript 7 through the `typescript-7` alias. Then: set `typescript` to 7, drop the alias, go back to `tsc --noEmit`, and remove the `typescript` ignore rule in `.github/dependabot.yml`. Until then, bump the `typescript-7` alias by hand.

## Repo settings

- [x] Repo description and website link.

## Recaps

- [x] Monthly recap at `/recap`: visits, weeks with a visit, time trained, milestones and PRs, goals completed, and the SBD total change, with arrows between months.
- [x] Yearly recap at `/recap/$year`: full-screen animated story slides (visits, busiest month, weeks, time trained, milestones, heaviest lift and SBD total, goals, summary).

## Navigation

- [x] One "More" menu in the mobile header lists Programs and Exercises, Stats and Achievements, then Account and Sign out, with dividers between the groups and the current page in bold. Stats (`/sessions/stats`) is in the desktop sidebar too.

## Milestones

### Cramped rows

- [x] Lift and PR badge on the first line, date and RPE on the second, note below at full width. Edit and delete live in one "⋯" menu.

### Page with 10+ exercises

- [x] One row per exercise with the best lift, milestone count and last date, linking to the exercise page. Sorted by most recent milestone, with a search box. Variations get their own row, since the exercise page only shows that exercise.

### Exercise picker order

- [x] The milestone and goal forms show "Most used" first (top 5 by milestone count, ties by name), then "Other exercises" A–Z.

## Exercises

### Machine or free weights

- Add `equipment` to `swol.exercises`: a Postgres enum `swol.equipment` with `machine` and `free_weight`, nullable for "not set".
- Migration tags the default exercises. Users set it on their own exercises in the new and edit forms.
- Show it as a badge on exercise rows, and add a filter (All · Free weights · Machine) to the exercises page.

## Auth

### Email code login

- [x] `/login` asks for an email, then a 6-digit code (`signInWithOtp`, then `verifyOtp` with `type: 'email'`), with "Send again" after 60 s and "Use a different email". Password and Google sign-in are gone, along with `/signup`, `/forgot-password` and `/reset-password`.
- [ ] Turn off the email/password and Google providers in Supabase only after swol, pouch and cubby all stop using them.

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
