import { describe, expect, it } from 'vitest'
import {
  firstRecapMonth,
  formatCountChange,
  formatTotalChange,
  isEmptyRecap,
  milestoneTimeline,
  monthRecap,
  recapMonth,
} from './recap'
import type { TrainingLog } from './recap'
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
    expect(formatCountChange(change, { year: 2026, month: 9 })).toBe(
      expected.replace(
        'Oct',
        new Date(2026, 9, 1).toLocaleDateString(undefined, { month: 'short' }),
      ),
    )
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
    expect(formatTotalChange(change, 'kg')).toBe(expected)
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
