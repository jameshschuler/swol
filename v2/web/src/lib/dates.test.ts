import { describe, expect, it } from 'vitest'
import {
  addMonths,
  dateFromKey,
  isInMonth,
  monthKey,
  monthOf,
  parseMonthKey,
  groupByDay,
  localDateKey,
  monthGrid,
  timeForDate,
} from './dates'

describe('localDateKey', () => {
  it('formats the local date with zero padding', () => {
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
  })
})

describe('dateFromKey', () => {
  it('reads a date key as local midnight', () => {
    expect(dateFromKey('2026-03-08')).toEqual(new Date(2026, 2, 8))
  })

  it('round-trips with localDateKey', () => {
    expect(localDateKey(dateFromKey('2026-12-31'))).toBe('2026-12-31')
  })
})

describe('monthGrid', () => {
  it('fills whole weeks starting on Sunday', () => {
    const days = monthGrid(2026, 9)
    expect(days).toHaveLength(35)
    expect(localDateKey(days[0])).toBe('2026-09-27')
    expect(localDateKey(days[34])).toBe('2026-10-31')
  })

  it('adds a sixth week when the month needs it', () => {
    const days = monthGrid(2026, 7)
    expect(days).toHaveLength(42)
    expect(localDateKey(days[0])).toBe('2026-07-26')
    expect(localDateKey(days[41])).toBe('2026-09-05')
  })

  it('needs only four weeks for a February that starts on Sunday', () => {
    expect(monthGrid(2026, 1)).toHaveLength(28)
  })
})

describe('groupByDay', () => {
  it('groups items by their local date', () => {
    const items = [
      { at: new Date(2026, 9, 1, 8).toISOString() },
      { at: new Date(2026, 9, 1, 20).toISOString() },
      { at: new Date(2026, 9, 2, 9).toISOString() },
    ]
    const days = groupByDay(items, (item) => item.at)
    expect(days.get('2026-10-01')).toHaveLength(2)
    expect(days.get('2026-10-02')).toHaveLength(1)
    expect(days.has('2026-10-03')).toBe(false)
  })
})

describe('timeForDate', () => {
  const now = new Date(2026, 9, 13, 18, 30)

  it('uses the current time when the date is today', () => {
    expect(timeForDate('2026-10-13', now)).toBe(now.toISOString())
  })

  it('uses local noon for an earlier date', () => {
    expect(timeForDate('2026-10-01', now)).toBe(
      new Date(2026, 9, 1, 12).toISOString(),
    )
  })
})

describe('addMonths', () => {
  it.each([
    [{ year: 2026, month: 10 }, 1, { year: 2026, month: 11 }],
    [{ year: 2026, month: 11 }, 1, { year: 2027, month: 0 }],
    [{ year: 2026, month: 0 }, -1, { year: 2025, month: 11 }],
    [{ year: 2026, month: 5 }, 0, { year: 2026, month: 5 }],
  ])('moves %o by %i', (month, by, expected) => {
    expect(addMonths(month, by)).toEqual(expected)
  })
})

describe('monthKey and parseMonthKey', () => {
  it('pads the month and reads it back', () => {
    expect(monthKey({ year: 2026, month: 0 })).toBe('2026-01')
    expect(parseMonthKey('2026-01')).toEqual({ year: 2026, month: 0 })
  })

  it.each(['2026-13', '2026-00', '2026-1', 'november', ''])(
    'rejects %j',
    (key) => {
      expect(parseMonthKey(key)).toBeNull()
    },
  )
})

describe('isInMonth', () => {
  const november = { year: 2026, month: 10 }

  it('uses the local date', () => {
    expect(
      isInMonth(new Date(2026, 10, 30, 23, 59).toISOString(), november),
    ).toBe(true)
    expect(isInMonth(new Date(2026, 11, 1, 0, 1).toISOString(), november)).toBe(
      false,
    )
  })

  it('matches monthOf', () => {
    expect(monthOf(new Date(2026, 10, 15))).toEqual(november)
  })
})
