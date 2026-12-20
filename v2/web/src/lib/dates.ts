export function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function dateFromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export const msPerHour = 60 * 60 * 1000
export const msPerWeek = 7 * 24 * msPerHour

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

export function startOfWeek(date: Date): Date {
  return addDays(date, -date.getDay())
}

export function timeForDate(dateKey: string, now: Date): string {
  if (dateKey === localDateKey(now)) {
    return now.toISOString()
  }
  const [year, month, day] = dateKey.split('-').map(Number)
  return new Date(year, month - 1, day, 12).toISOString()
}

export function daysInMonth({ year, month }: CalendarMonth): number {
  return new Date(year, month + 1, 0).getDate()
}

export function monthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1)
  const start = new Date(year, month, 1 - first.getDay())
  const weeks = Math.ceil((first.getDay() + daysInMonth({ year, month })) / 7)
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i))
}

export function groupByDay<T>(
  items: T[],
  dateOf: (item: T) => string,
): Map<string, T[]> {
  const days = new Map<string, T[]>()
  for (const item of items) {
    const key = localDateKey(new Date(dateOf(item)))
    days.set(key, [...(days.get(key) ?? []), item])
  }
  return days
}

export function formatMonth({ year, month }: CalendarMonth): string {
  return new Date(year, month, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  })
}

export interface CalendarMonth {
  year: number
  month: number
}

export function monthOf(date: Date): CalendarMonth {
  return { year: date.getFullYear(), month: date.getMonth() }
}

export function addMonths(
  { year, month }: CalendarMonth,
  months: number,
): CalendarMonth {
  return monthOf(new Date(year, month + months, 1))
}

export function monthKey({ year, month }: CalendarMonth): string {
  return `${year}-${String(month + 1).padStart(2, '0')}`
}

const monthKeyPattern = /^(\d{4})-(0[1-9]|1[0-2])$/

export function parseMonthKey(key: string): CalendarMonth | null {
  const match = monthKeyPattern.exec(key)
  return match ? { year: Number(match[1]), month: Number(match[2]) - 1 } : null
}

export interface DateRange {
  start: Date
  end: Date
}

export function monthRange({ year, month }: CalendarMonth): DateRange {
  return { start: new Date(year, month, 1), end: new Date(year, month + 1, 1) }
}

export function yearRange(year: number): DateRange {
  return { start: new Date(year, 0, 1), end: new Date(year + 1, 0, 1) }
}

export function isInRange(iso: string, { start, end }: DateRange): boolean {
  const time = Date.parse(iso)
  return time >= start.getTime() && time < end.getTime()
}

export function weekStartsInRange(
  { start, end }: DateRange,
  now: Date,
): Date[] {
  const weeks: Date[] = []
  for (
    let week = startOfWeek(start);
    week < end && week <= now;
    week = addDays(week, 7)
  ) {
    weeks.push(week)
  }
  return weeks
}
