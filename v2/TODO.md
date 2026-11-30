# Swol v2 TODO

## Smaller tasks

- [ ] Write a short overview of each part of the system (web, API, database, Supabase auth, Render) and how they connect.

## Programs

Tag each visit with the program week and day it covered (e.g. 11/23 was Week 2 · Day 2), and build programs in the app instead of a Google Doc.

### Data

- `programs` table: `id`, `user_id`, `name`, `weeks`, `days_per_week`, `workouts jsonb`, timestamps. Owner-only RLS.
- `weeks` and `days_per_week` are real columns so the API can reject an out-of-range week or day and roll the last day over to next week's Day 1.
- `workouts` is JSON that only the builder reads, so its shape can change without migrations. The API only checks that it's valid, under a size cap, and that `schedule` has `weeks` rows of `days_per_week` entries.
- `user_settings.active_program_id` picks the program used for suggestions.
- `workout_sessions` gets `program_id`, `program_week` and `program_day`. Week and day are set together or not at all.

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

- Builder at `/programs`: name, weeks, days per week, workouts with exercises from the exercise list, the progression table, and the schedule grid with a "repeat A/B" fill. Mark one program active.
- Check-in card: "Next: Week 2 · Day 2 — Heavy Bench & Posterior Chain", pre-filled and editable. "Next" is the slot after the last tagged visit.
- Session page: show and edit the week and day, and list that day's workout.
- History tiles: show "W2 · D2" on tagged visits.

### Steps

- [ ] Week and day on visits, no program yet. Suggest the next day from past tags. (API started in a stash on `feature/check-in-program-day`.)
- [ ] Programs API: table, CRUD, active program, `program_id` on sessions, week/day bounds check.
- [ ] Builder UI, with the 6-week A/B powerbuilding program as a starter template.
- [ ] Hook it up: next-workout card, workout on the session page, pre-fill from `days_per_week`.
