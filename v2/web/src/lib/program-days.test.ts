import { describe, expect, it } from 'vitest'
import {
  isCountInRange,
  nextProgramDay,
  parseProgramDay,
  programDayTag,
  taggedVisitCount,
} from './program-days'
import type { Program, WorkoutSession } from '#/types/api'

const powerbuilding: Program = {
  id: 'p1',
  name: 'Powerbuilding',
  weeks: 6,
  daysPerWeek: 3,
  plan: {},
  createdAt: '2026-11-01T12:00:00Z',
}

const ppl: Program = {
  id: 'p2',
  name: 'PPL',
  weeks: 4,
  daysPerWeek: 6,
  plan: {},
  createdAt: '2026-10-01T12:00:00Z',
}

const visit = (
  startedAt: string,
  programId: string | null,
  programWeek: number | null,
  programDay: number | null,
): WorkoutSession => ({
  id: startedAt,
  kind: 'check_in',
  status: 'completed',
  startedAt,
  pausedAt: null,
  pausedSeconds: 0,
  endedAt: startedAt,
  notes: null,
  programId,
  programWeek,
  programDay,
  createdAt: startedAt,
})

describe('nextProgramDay', () => {
  it('has no suggestion without programs', () => {
    expect(nextProgramDay([], [])).toBeNull()
  })

  it('leaves visits untagged until one is tagged by hand', () => {
    expect(
      nextProgramDay(
        [visit('2026-11-20T12:00:00Z', null, null, null)],
        [powerbuilding, ppl],
      ),
    ).toBeNull()
  })

  it('suggests the day after the most recent tagged visit', () => {
    expect(
      nextProgramDay(
        [
          visit('2026-11-23T12:00:00Z', 'p1', 2, 2),
          visit('2026-11-25T12:00:00Z', null, null, null),
          visit('2026-11-20T12:00:00Z', 'p1', 2, 1),
        ],
        [powerbuilding],
      ),
    ).toEqual({ programId: 'p1', week: 2, day: 3 })
  })

  it("rolls over after the program's last day of the week", () => {
    expect(
      nextProgramDay(
        [visit('2026-11-23T12:00:00Z', 'p1', 2, 3)],
        [powerbuilding],
      ),
    ).toEqual({ programId: 'p1', week: 3, day: 1 })
  })

  it('follows the program used most recently', () => {
    expect(
      nextProgramDay(
        [
          visit('2026-11-20T12:00:00Z', 'p1', 1, 1),
          visit('2026-11-23T12:00:00Z', 'p2', 1, 4),
        ],
        [powerbuilding, ppl],
      ),
    ).toEqual({ programId: 'p2', week: 1, day: 5 })
  })

  it('ignores visits from a deleted program', () => {
    expect(
      nextProgramDay(
        [
          visit('2026-11-20T12:00:00Z', 'p1', 1, 1),
          visit('2026-11-23T12:00:00Z', 'gone', 3, 2),
        ],
        [powerbuilding],
      ),
    ).toEqual({ programId: 'p1', week: 1, day: 2 })
  })

  it('has no suggestion once the program is finished', () => {
    expect(
      nextProgramDay(
        [visit('2026-11-23T12:00:00Z', 'p1', 6, 3)],
        [powerbuilding],
      ),
    ).toBeNull()
  })
})

describe('parseProgramDay', () => {
  it('is untagged without a program', () => {
    expect(parseProgramDay(undefined, '2', '3')).toBeNull()
  })

  it.each([
    ['2', '3', { programId: 'p1', week: 2, day: 3 }],
    ['6', '3', { programId: 'p1', week: 6, day: 3 }],
    ['', '', 'invalid'],
    ['2', '', 'invalid'],
    ['0', '1', 'invalid'],
    ['7', '1', 'invalid'],
    ['1', '4', 'invalid'],
    ['1.5', '1', 'invalid'],
  ])('week %j day %j', (week, day, want) => {
    expect(parseProgramDay(powerbuilding, week, day)).toEqual(want)
  })
})

describe('taggedVisitCount', () => {
  it('counts only visits tagged with the program', () => {
    const sessions = [
      visit('2026-11-20T12:00:00Z', 'p1', 1, 1),
      visit('2026-11-21T12:00:00Z', 'p2', 1, 1),
      visit('2026-11-22T12:00:00Z', null, null, null),
      visit('2026-11-23T12:00:00Z', 'p1', 1, 2),
    ]
    expect(taggedVisitCount(sessions, 'p1')).toBe(2)
    expect(taggedVisitCount([], 'p1')).toBe(0)
  })
})

describe('isCountInRange', () => {
  it.each([
    ['1', 7, true],
    ['7', 7, true],
    ['', 7, false],
    ['0', 7, false],
    ['8', 7, false],
    ['2.5', 7, false],
    ['abc', 7, false],
  ])('%j up to %i', (value, max, want) => {
    expect(isCountInRange(value, max)).toBe(want)
  })
})

describe('programDayTag', () => {
  it('keeps the week and day after the program is deleted', () => {
    expect(programDayTag(visit('2026-11-20T12:00:00Z', null, 2, 3))).toEqual({
      week: 2,
      day: 3,
    })
  })

  it('is empty for an untagged visit', () => {
    expect(
      programDayTag(visit('2026-11-20T12:00:00Z', null, null, null)),
    ).toBeNull()
  })
})
