import { describe, expect, it } from 'vitest'
import {
  formatClock,
  formatCount,
  formatSign,
  truncateText,
  formatDate,
  formatDuration,
  formatHours,
  formatList,
  formatMonthName,
  formatProgramDay,
  formatShortDateWithYear,
  formatShortProgramDay,
  formatWeekdayName,
} from './format'

describe('formatClock', () => {
  it.each([
    [0, '0:00'],
    [59, '0:59'],
    [61, '1:01'],
    [3599, '59:59'],
    [3600, '1:00:00'],
    [3725, '1:02:05'],
  ])('formats %i seconds as %s', (seconds, expected) => {
    expect(formatClock(seconds)).toBe(expected)
  })
})

describe('formatDuration', () => {
  it.each([
    [0, '0m 0s'],
    [42, '0m 42s'],
    [60, '1m 0s'],
    [3599, '59m 59s'],
    [3600, '1h 0m 0s'],
    [5465, '1h 31m 5s'],
  ])('formats %i seconds as %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected)
  })
})

describe('formatHours', () => {
  it.each([
    [0, '0 h'],
    [5400, '1.5 h'],
    [45000, '12.5 h'],
    [3601, '1 h'],
  ])('formats %i seconds as %s', (seconds, expected) => {
    expect(formatHours(seconds)).toBe(expected)
  })
})

describe('formatSign', () => {
  it.each([
    [3, '+'],
    [-0.5, '−'],
    [0, ''],
  ])('signs %d as %j', (change, expected) => {
    expect(formatSign(change)).toBe(expected)
  })
})

describe('truncateText', () => {
  it('keeps text that fits', () => {
    expect(truncateText('Squat', 5)).toBe('Squat')
  })

  it('cuts long text to the limit with an ellipsis', () => {
    expect(truncateText('Paused Bench Press', 10)).toBe('Paused Be…')
  })

  it('keeps empty text', () => {
    expect(truncateText('', 5)).toBe('')
  })
})

describe('formatCount', () => {
  it.each([
    [0, 'milestone', '0 milestones'],
    [1, 'milestone', '1 milestone'],
    [12, 'visit', '12 visits'],
    [1250, 'visit', '1,250 visits'],
  ])('formats %i %s', (count, word, expected) => {
    expect(formatCount(count, word)).toBe(expected)
  })
})

describe('formatWeekdayName', () => {
  it.each(['long', 'short', 'narrow'] as const)(
    'starts the week on Sunday, %s',
    (width) => {
      expect(formatWeekdayName(0, width)).toBe(
        new Date(2026, 0, 4).toLocaleDateString(undefined, { weekday: width }),
      )
    },
  )
})

describe('formatMonthName', () => {
  it.each(['long', 'narrow'] as const)('names the month %s', (width) => {
    const date = new Date(2026, 2, 1)
    expect(formatMonthName(date, width)).toBe(
      date.toLocaleDateString(undefined, { month: width }),
    )
  })
})

describe('formatDate', () => {
  it('spells out the day of the week', () => {
    const iso = new Date(2026, 9, 27, 12).toISOString()
    const weekday = new Date(2026, 9, 27).toLocaleDateString(undefined, {
      weekday: 'long',
    })
    expect(formatDate(iso).startsWith(weekday)).toBe(true)
  })
})

describe('formatList', () => {
  it('is empty for no items', () => {
    expect(formatList([])).toBe('')
  })

  it('returns a single item as it is', () => {
    expect(formatList(['Deadlift'])).toBe('Deadlift')
  })

  it('separates every item in order', () => {
    expect(formatList(['Squat', 'Bench Press', 'Deadlift'])).toMatch(
      /^Squat.+Bench Press.+Deadlift$/,
    )
  })
})

describe('formatShortDateWithYear', () => {
  it('includes the year', () => {
    expect(formatShortDateWithYear(new Date(2025, 2, 14))).toContain('2025')
  })
})

describe('formatProgramDay', () => {
  it('spells out the week and day', () => {
    expect(formatProgramDay({ week: 2, day: 3 })).toBe('Week 2 · Day 3')
  })

  it('shortens to fit a history tile', () => {
    expect(formatShortProgramDay({ week: 12, day: 3 })).toBe('W12 · D3')
  })
})
