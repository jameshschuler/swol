import type { WeekAndDay } from './program-days'

const pad = (value: number) => String(value).padStart(2, '0')

export function formatClock(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(secs)}`
    : `${minutes}:${pad(secs)}`
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const minutesAndSeconds = `${minutes}m ${seconds % 60}s`
  return hours > 0 ? `${hours}h ${minutesAndSeconds}` : minutesAndSeconds
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatShortDate(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function formatShortDateWithYear(date: Date): string {
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatShortMonth(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'short' })
}

export function formatMonthName(date: Date, width: 'long' | 'narrow'): string {
  return date.toLocaleDateString(undefined, { month: width })
}

export function formatSign(change: number): string {
  if (change === 0) {
    return ''
  }
  return change > 0 ? '+' : '−'
}

export function truncateText(text: string, maxLength: number): string {
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text
}

export function formatCount(count: number, word: string): string {
  return `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`
}

export function formatWeekdayName(
  weekday: number,
  width: 'long' | 'short' | 'narrow',
): string {
  return new Date(2026, 0, 4 + weekday).toLocaleDateString(undefined, {
    weekday: width,
  })
}

export function formatShortWeekday(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'short' })
}

export function formatHours(seconds: number): string {
  return `${Number((seconds / 3600).toFixed(1))} h`
}

export function formatProgramDay({ week, day }: WeekAndDay): string {
  return `Week ${week} · Day ${day}`
}

export function formatShortProgramDay({ week, day }: WeekAndDay): string {
  return `W${week} · D${day}`
}

export function formatList(items: string[]): string {
  return new Intl.ListFormat(undefined).format(items)
}
