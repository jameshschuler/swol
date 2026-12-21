import { describe, expect, it } from 'vitest'
import {
  firstRecapMonth,
  formatCountChange,
  formatTotalChange,
  isEmptyRecap,
  prCount,
  milestoneTimeline,
  monthRecap,
  recapMonth,
  recapYear,
  timeOfDay,
  yearRecap,
  yearRecapSlides,
} from './recap'
import type { TrainingLog, YearRecap } from './recap'
import type { Goal, Milestone, WorkoutSession } from '#/types/api'

const now = new Date(2026, 11, 18, 12)
const november = { year: 2026, month: 10 }
const at = (month: number, date: number, hour = 9) =>
  new Date(2026, month, date, hour).toISOString()

const session = (
  id: string,
  startedAt: string,
  overrides: Partial<WorkoutSession> = {},
): WorkoutSession => ({
  id,
  kind: 'workout',
  status: 'completed',
  startedAt,
  pausedAt: null,
  pausedSeconds: 0,
  endedAt: new Date(Date.parse(startedAt) + 3600_000).toISOString(),
  notes: null,
  programId: null,
  programWeek: null,
  programDay: null,
  createdAt: startedAt,
  ...overrides,
})

const single = (
  id: string,
  exerciseName: string,
  weightKg: number,
  achievedAt: string,
): Milestone => ({
  id,
  exerciseId: exerciseName,
  exerciseName,
  weight: weightKg,
  unit: 'kg',
  weightKg,
  reps: 1,
  achievedAt,
  baseExerciseId: null,
  baseExerciseName: null,
  rpe: null,
  note: null,
})

const goal = (id: string, completedAt: string | null): Goal => ({
  id,
  exerciseId: 'Squat',
  exerciseName: 'Squat',
  targetWeight: 200,
  unit: 'kg',
  targetWeightKg: 200,
  targetReps: 1,
  completedAt,
  completedMilestoneId: null,
  createdAt: at(8, 1),
})

const emptyLog: TrainingLog = {
  sessions: [],
  legacyCheckIns: [],
  milestones: [],
  goals: [],
}

describe('monthRecap', () => {
  it('counts visits, weeks and workouts in the month only', () => {
    const recap = monthRecap(
      {
        ...emptyLog,
        sessions: [
          session('a', at(10, 2)),
          session('b', at(10, 3)),
          session('c', at(10, 20)),
          session('checkIn', at(10, 21), { kind: 'check_in' }),
          session('open', at(10, 22), { status: 'active', endedAt: null }),
          session('october', at(9, 30)),
        ],
        legacyCheckIns: [{ id: 1, checkedInAt: at(10, 25) }],
      },
      november,
      'kg',
      now,
    )
    expect(recap.visits).toBe(5)
    expect(recap.previousVisits).toBe(1)
    expect(recap.weeksWithVisit).toBe(3)
    expect(recap.weeks).toBe(5)
    expect(recap.workouts).toBe(3)
    expect(recap.secondsTrained).toBe(3 * 3600)
  })

  it('only counts weeks that have started in the current month', () => {
    const recap = monthRecap(emptyLog, { year: 2026, month: 11 }, 'kg', now)
    expect(recap.weeks).toBe(3)
  })

  it('lists the month’s milestones by date and marks PRs from all history', () => {
    const recap = monthRecap(
      {
        ...emptyLog,
        milestones: [
          single('late', 'Squat', 190, at(10, 20)),
          single('october', 'Squat', 180, at(9, 1)),
          single('early', 'Squat', 170, at(10, 5)),
        ],
      },
      november,
      'kg',
      now,
    )
    expect(recap.milestones.map(({ id }) => id)).toEqual(['early', 'late'])
    expect(recap.records.has('late')).toBe(true)
    expect(recap.records.has('early')).toBe(false)
  })

  it('lists goals completed in the month', () => {
    const recap = monthRecap(
      {
        ...emptyLog,
        goals: [
          goal('done', at(10, 12)),
          goal('october', at(9, 12)),
          goal('open', null),
        ],
      },
      november,
      'kg',
      now,
    )
    expect(recap.goalsCompleted.map(({ id }) => id)).toEqual(['done'])
  })

  it('reports the SBD total at the start and end of the month', () => {
    const recap = monthRecap(
      {
        ...emptyLog,
        milestones: [
          single('s', 'Squat', 180, at(9, 1)),
          single('b', 'Bench Press', 120, at(9, 2)),
          single('d', 'Deadlift', 220, at(9, 3)),
          single('s2', 'Squat', 190, at(10, 10)),
          single('d2', 'Deadlift', 230, at(11, 1)),
        ],
      },
      november,
      'kg',
      now,
    )
    expect(recap.sbdTotal).toEqual({ start: 520, end: 530 })
  })

  it('has no SBD total without all three lifts', () => {
    const recap = monthRecap(
      { ...emptyLog, milestones: [single('s', 'Squat', 180, at(10, 1))] },
      november,
      'kg',
      now,
    )
    expect(recap.sbdTotal).toEqual({ start: null, end: null })
  })
})

describe('prCount', () => {
  it('counts the period’s milestones that were PRs when set', () => {
    const recap = monthRecap(
      {
        ...emptyLog,
        milestones: [
          single('a', 'Squat', 170, at(10, 1)),
          single('b', 'Squat', 160, at(10, 8)),
          single('c', 'Squat', 180, at(10, 15)),
        ],
      },
      november,
      'kg',
      now,
    )
    expect(prCount(recap)).toBe(2)
  })

  it('is zero with no milestones', () => {
    expect(prCount(monthRecap(emptyLog, november, 'kg', now))).toBe(0)
  })
})

describe('isEmptyRecap', () => {
  it('is empty with nothing logged', () => {
    expect(isEmptyRecap(monthRecap(emptyLog, november, 'kg', now))).toBe(true)
  })

  it('is not empty with only a completed goal', () => {
    const log = { ...emptyLog, goals: [goal('done', at(10, 12))] }
    expect(isEmptyRecap(monthRecap(log, november, 'kg', now))).toBe(false)
  })
})

describe('firstRecapMonth', () => {
  it('is the earliest visit or milestone', () => {
    const log = {
      ...emptyLog,
      legacyCheckIns: [{ id: 1, checkedInAt: at(3, 10) }],
      milestones: [single('m', 'Squat', 100, at(1, 10))],
    }
    expect(firstRecapMonth(log, now)).toEqual({ year: 2026, month: 1 })
  })

  it('counts a goal completed before any visit or milestone', () => {
    const log = { ...emptyLog, goals: [goal('done', at(0, 10))] }
    expect(firstRecapMonth(log, now)).toEqual({ year: 2026, month: 0 })
  })

  it('is this month with nothing logged', () => {
    expect(firstRecapMonth(emptyLog, now)).toEqual({ year: 2026, month: 11 })
  })
})

describe('recapMonth', () => {
  const first = { year: 2026, month: 2 }

  it.each([
    ['2026-11', november],
    [undefined, { year: 2026, month: 11 }],
    ['nonsense', { year: 2026, month: 11 }],
    ['2027-01', { year: 2026, month: 11 }],
    ['2025-06', first],
  ])('reads %j', (key, expected) => {
    expect(recapMonth(key, first, now)).toEqual(expected)
  })
})

describe('formatCountChange', () => {
  it.each([
    [3, '+3 vs Oct'],
    [-2, '−2 vs Oct'],
    [0, 'Same as Oct'],
  ])('formats %i', (change, expected) => {
    expect(formatCountChange(change, 'Oct')).toBe(expected)
  })
})

describe('formatTotalChange', () => {
  it.each([
    [{ start: 500, end: 520 }, '+20 kg this month'],
    [{ start: 520, end: 500 }, '−20 kg this month'],
    [{ start: 500, end: 500.01 }, 'No change'],
    [{ start: null, end: 500 }, 'First total'],
    [{ start: null, end: null }, undefined],
  ])('formats %o', (change, expected) => {
    expect(formatTotalChange(change, 'kg', 'month')).toBe(expected)
  })

  it('names the period', () => {
    expect(formatTotalChange({ start: 500, end: 540 }, 'kg', 'year')).toBe(
      '+40 kg this year',
    )
  })
})

describe('milestoneTimeline', () => {
  it('puts each exercise on a row by name and groups lifts by day', () => {
    const timeline = milestoneTimeline(
      [
        single('s2', 'Squat', 190, at(10, 24, 10)),
        single('s1', 'Squat', 180, at(10, 24, 9)),
        single('d1', 'Deadlift', 250, at(10, 1)),
      ],
      new Set(['s2']),
      november,
    )
    expect(timeline.exercises).toEqual(['Deadlift', 'Squat'])
    expect(timeline.daysInMonth).toBe(30)
    expect(
      timeline.days.map(({ row, day, hasRecord, milestones }) => ({
        row,
        day,
        hasRecord,
        ids: milestones.map(({ id }) => id),
      })),
    ).toEqual([
      { row: 0, day: 1, hasRecord: false, ids: ['d1'] },
      { row: 1, day: 24, hasRecord: true, ids: ['s1', 's2'] },
    ])
  })

  it('is empty with no milestones', () => {
    expect(milestoneTimeline([], new Set(), november)).toEqual({
      exercises: [],
      daysInMonth: 30,
      days: [],
    })
  })
})

describe('yearRecap', () => {
  const log: TrainingLog = {
    ...emptyLog,
    sessions: [
      session('jan', at(0, 6)),
      session('mar1', at(2, 3)),
      session('mar2', at(2, 10)),
      session('mar3', at(2, 17)),
      session('lastYear', new Date(2025, 11, 30, 9).toISOString()),
    ],
    milestones: [
      single('b1', 'Bench Press', 100, at(1, 1)),
      single('b2', 'Bench Press', 105, at(4, 1)),
      single('d1', 'Deadlift', 220, at(5, 1)),
      single('old', 'Deadlift', 300, new Date(2025, 5, 1).toISOString()),
    ],
  }

  it('counts the year’s visits against last year', () => {
    const recap = yearRecap(log, 2026, 'kg', now)
    expect(recap.visits).toBe(4)
    expect(recap.previousVisits).toBe(1)
    expect(recap.workouts).toBe(4)
    expect(recap.weeks).toBe(51)
  })

  it('counts visits by month and finds the busiest', () => {
    const recap = yearRecap(log, 2026, 'kg', now)
    expect(recap.visitsByMonth.map(({ visits }) => visits)).toEqual([
      1, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ])
    expect(recap.visitsByMonth[0].start).toEqual(new Date(2026, 0, 1))
    expect(recap.busiestMonth).toBe(2)
  })

  it('finds the longest run of weeks inside the year', () => {
    expect(yearRecap(log, 2026, 'kg', now).longestStreak).toBe(3)
  })

  it('finds the most logged exercise and the heaviest lift of the year', () => {
    const recap = yearRecap(log, 2026, 'kg', now)
    expect(recap.topExercise).toEqual({ name: 'Bench Press', count: 2 })
    expect(recap.heaviestLift?.id).toBe('d1')
  })

  it('breaks a tie for most logged by name', () => {
    const recap = yearRecap(
      {
        ...emptyLog,
        milestones: [
          single('s', 'Squat', 100, at(1, 1)),
          single('b', 'Bench Press', 80, at(1, 2)),
        ],
      },
      2026,
      'kg',
      now,
    )
    expect(recap.topExercise).toEqual({ name: 'Bench Press', count: 1 })
  })

  it('has no busiest month, top exercise or heaviest lift with nothing logged', () => {
    const recap = yearRecap(emptyLog, 2026, 'kg', now)
    expect(recap.busiestMonth).toBeNull()
    expect(recap.longestStreak).toBe(0)
    expect(recap.topExercise).toBeNull()
    expect(recap.heaviestLift).toBeNull()
  })

  it('lists achievements unlocked during the year only', () => {
    const codes = yearRecap(log, 2026, 'kg', now).achievementsUnlocked.map(
      ({ achievement }) => achievement.code,
    )
    expect(codes).toEqual(['bench-press', 'comeback'])
  })

  it('has no achievements unlocked with nothing logged', () => {
    expect(yearRecap(emptyLog, 2026, 'kg', now).achievementsUnlocked).toEqual(
      [],
    )
  })

  it('has no heaviest lift when every milestone is bodyweight', () => {
    const recap = yearRecap(
      { ...emptyLog, milestones: [single('p', 'Pull-up', 0, at(1, 1))] },
      2026,
      'kg',
      now,
    )
    expect(recap.heaviestLift).toBeNull()
  })
})

describe('yearRecap weekdays', () => {
  it('counts the year’s visits by weekday and finds the favorite', () => {
    const recap = yearRecap(
      {
        ...emptyLog,
        sessions: [
          session('mon1', at(2, 2)),
          session('mon2', at(2, 9)),
          session('wed', at(2, 4)),
          session('lastYear', new Date(2025, 5, 3, 9).toISOString()),
        ],
      },
      2026,
      'kg',
      now,
    )
    expect(recap.visitsByWeekday).toEqual([0, 2, 0, 1, 0, 0, 0])
    expect(recap.favoriteWeekday).toBe(1)
  })

  it('has no favorite with no visits', () => {
    expect(yearRecap(emptyLog, 2026, 'kg', now).favoriteWeekday).toBeNull()
  })
})

describe('yearRecap training time', () => {
  it('finds the usual and earliest workout start, ignoring check-ins', () => {
    const recap = yearRecap(
      {
        ...emptyLog,
        sessions: [
          session('late', at(2, 2, 19)),
          session('early', at(2, 3, 5)),
          session('usual', at(2, 4, 7)),
          session('checkIn', at(2, 5, 4), { kind: 'check_in' }),
        ],
      },
      2026,
      'kg',
      now,
    )
    expect(recap.trainingTime?.usual.id).toBe('usual')
    expect(recap.trainingTime?.earliest.id).toBe('early')
  })

  it('counts a session after midnight as late, not early', () => {
    const recap = yearRecap(
      {
        ...emptyLog,
        sessions: [
          session('evening', at(2, 2, 18)),
          session('afterMidnight', at(2, 4, 0)),
          session('morning', at(2, 5, 6)),
        ],
      },
      2026,
      'kg',
      now,
    )
    expect(recap.trainingTime?.earliest.id).toBe('morning')
    expect(recap.trainingTime?.usual.id).toBe('evening')
  })

  it('has no training time without workouts', () => {
    expect(yearRecap(emptyLog, 2026, 'kg', now).trainingTime).toBeNull()
  })
})

describe('timeOfDay', () => {
  it.each([
    [5, 'morning'],
    [11, 'morning'],
    [12, 'midday'],
    [16, 'midday'],
    [17, 'evening'],
    [22, 'evening'],
    [23, 'evening'],
    [0, 'evening'],
    [3, 'evening'],
    [4, 'morning'],
  ])('puts %i:00 in the %s', (hour, expected) => {
    expect(timeOfDay(new Date(2026, 2, 1, hour).toISOString())).toBe(expected)
  })
})

describe('yearRecap biggest gain', () => {
  const gainOf = (milestones: Milestone[]) =>
    yearRecap({ ...emptyLog, milestones }, 2026, 'kg', now).biggestGain

  it('measures from the best before the year to the best in it', () => {
    expect(
      gainOf([
        single('old', 'Squat', 150, new Date(2025, 5, 1).toISOString()),
        single('a', 'Squat', 140, at(1, 1)),
        single('b', 'Squat', 170, at(5, 1)),
      ]),
    ).toEqual({ exerciseName: 'Squat', start: 150, end: 170 })
  })

  it('measures from the first lift of the year for a new exercise', () => {
    expect(
      gainOf([
        single('a', 'Bench Press', 100, at(1, 1)),
        single('b', 'Bench Press', 110, at(5, 1)),
      ]),
    ).toEqual({ exerciseName: 'Bench Press', start: 100, end: 110 })
  })

  it('picks the exercise that gained the most', () => {
    expect(
      gainOf([
        single('b1', 'Bench Press', 100, at(1, 1)),
        single('b2', 'Bench Press', 105, at(5, 1)),
        single('d1', 'Deadlift', 200, at(1, 1)),
        single('d2', 'Deadlift', 230, at(5, 1)),
      ])?.exerciseName,
    ).toBe('Deadlift')
  })

  it('has no gain when the year never beat the old best', () => {
    expect(
      gainOf([
        single('old', 'Squat', 200, new Date(2025, 5, 1).toISOString()),
        single('a', 'Squat', 180, at(1, 1)),
      ]),
    ).toBeNull()
  })

  it('ignores sets with too many reps for an estimate', () => {
    expect(
      gainOf([
        single('a', 'Squat', 100, at(1, 1)),
        { ...single('b', 'Squat', 150, at(5, 1)), reps: 20 },
      ]),
    ).toBeNull()
  })
})

describe('recapYear', () => {
  it.each([
    ['2026', 2026],
    ['2025', 2025],
    ['2020', 2024],
    ['2030', 2026],
    ['nonsense', 2026],
    ['20261', 2026],
  ])('reads %j', (key, expected) => {
    expect(recapYear(key, 2024, now)).toBe(expected)
  })
})

describe('yearRecapSlides', () => {
  const kinds = (recap: YearRecap) =>
    yearRecapSlides(recap).map(({ kind }) => kind)

  it('carries the data each optional slide needs', () => {
    const recap = yearRecap(
      { ...emptyLog, sessions: [session('a', at(2, 3, 6))] },
      2026,
      'kg',
      now,
    )
    expect(yearRecapSlides(recap)).toContainEqual({
      kind: 'months',
      busiestMonth: 2,
    })
    expect(yearRecapSlides(recap)).toContainEqual({
      kind: 'clock',
      trainingTime: recap.trainingTime,
    })
  })

  it('shows only the intro and summary with nothing logged', () => {
    expect(kinds(yearRecap(emptyLog, 2026, 'kg', now))).toEqual([
      'intro',
      'summary',
    ])
  })

  it('shows every slide that has data', () => {
    const recap = yearRecap(
      {
        ...emptyLog,
        sessions: [session('a', at(2, 3))],
        milestones: [
          single('s', 'Squat', 180, at(2, 3)),
          single('s2', 'Squat', 190, at(2, 10)),
        ],
        goals: [goal('done', at(2, 4))],
      },
      2026,
      'kg',
      now,
    )
    expect(kinds(recap)).toEqual([
      'intro',
      'visits',
      'months',
      'weeks',
      'weekday',
      'time',
      'clock',
      'milestones',
      'gain',
      'lifts',
      'goals',
      'achievements',
      'summary',
    ])
  })

  it('skips time trained when every visit is a check-in', () => {
    const recap = yearRecap(
      {
        ...emptyLog,
        sessions: [session('c', at(2, 3), { kind: 'check_in' })],
      },
      2026,
      'kg',
      now,
    )
    expect(kinds(recap)).toEqual([
      'intro',
      'visits',
      'months',
      'weeks',
      'weekday',
      'achievements',
      'summary',
    ])
  })
})
