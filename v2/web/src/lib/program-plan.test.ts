import { describe, expect, it } from 'vitest'
import { hasProgression, normalizePlan, workoutFor } from './program-plan'
import type { ProgramPlan } from '#/types/api'

const heavyBench = {
  id: 'a',
  name: 'Heavy Bench & Posterior Chain',
  exercises: [
    {
      exerciseId: 'bench',
      prescription: '1 × RM + 3 back-offs',
      mainLift: true,
    },
  ],
}
const squat = { id: 'b', name: 'Squat & Rows', exercises: [] }

const plan = (overrides: Partial<ProgramPlan> = {}): ProgramPlan => ({
  notes: '',
  progression: [
    { topSet: '10RM', backOff: '3 × 6-8 @ 75%', focus: 'Hypertrophy' },
    { topSet: '8RM', backOff: '3 × 5-7 @ 78%', focus: 'Hypertrophy' },
  ],
  workouts: [heavyBench, squat],
  schedule: [
    ['a', 'b'],
    ['b', ''],
  ],
  ...overrides,
})

describe('normalizePlan', () => {
  it('fills an empty plan to the program size', () => {
    expect(normalizePlan({}, 2, 3)).toEqual({
      notes: '',
      workouts: [],
      progression: [
        { topSet: '', backOff: '', focus: '' },
        { topSet: '', backOff: '', focus: '' },
      ],
      schedule: [
        ['', '', ''],
        ['', '', ''],
      ],
    })
  })

  it('trims weeks and days past the program size', () => {
    const normalized = normalizePlan(plan(), 1, 1)
    expect(normalized.schedule).toEqual([['a']])
    expect(normalized.progression).toHaveLength(1)
  })

  it('clears slots that name a missing workout', () => {
    expect(
      normalizePlan(plan({ schedule: [['a', 'gone']] }), 1, 2).schedule,
    ).toEqual([['a', '']])
  })
})

describe('workoutFor', () => {
  it("finds the day's workout", () => {
    expect(workoutFor(plan(), 1, 2)).toBe(squat)
  })

  it('is empty for a rest day or a day past the plan', () => {
    expect(workoutFor(plan(), 2, 2)).toBeUndefined()
    expect(workoutFor(plan(), 5, 1)).toBeUndefined()
    expect(workoutFor({}, 1, 1)).toBeUndefined()
  })
})

describe('hasProgression', () => {
  it('is true when any week has a target', () => {
    expect(hasProgression(plan())).toBe(true)
  })

  it('is false when every week is blank', () => {
    expect(hasProgression(normalizePlan({}, 3, 2))).toBe(false)
  })
})
