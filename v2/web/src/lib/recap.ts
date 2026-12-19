import {
  addMonths,
  dateFromKey,
  daysInMonth,
  isInMonth,
  localDateKey,
  monthGrid,
  monthKey,
  monthOf,
  parseMonthKey,
  startOfWeek,
} from './dates'
import type { CalendarMonth } from './dates'
import { formatShortMonth, formatSign } from './format'
import { recordsWhenSet } from './milestones'
import { elapsedSeconds } from './sessions'
import {
  completedWorkouts,
  firstVisit,
  visitDays,
  visitDaysInMonth,
} from './stats'
import { powerliftingTotal, totalHistory } from './totals'
import type { TotalPoint } from './totals'
import { formatWeight, roundWeight } from './units'
import type {
  Goal,
  LegacyCheckIn,
  Milestone,
  WeightUnit,
  WorkoutSession,
} from '#/types/api'

export interface TrainingLog {
  sessions: WorkoutSession[]
  legacyCheckIns: LegacyCheckIn[]
  milestones: Milestone[]
  goals: Goal[]
}

export interface TotalChange {
  start: number | null
  end: number | null
}

export interface MonthRecap {
  visits: number
  previousVisits: number
  weeksWithVisit: number
  weeks: number
  workouts: number
  secondsTrained: number
  milestones: Milestone[]
  records: Set<string>
  goalsCompleted: Goal[]
  sbdTotal: TotalChange
}

const byDate = (a: { achievedAt: string }, b: { achievedAt: string }) =>
  Date.parse(a.achievedAt) - Date.parse(b.achievedAt)

function totalBefore(points: TotalPoint[], date: Date): number | null {
  const before = points.filter(
    (point) => Date.parse(point.achievedAt) < date.getTime(),
  )
  return before.at(-1)?.total ?? null
}

export function monthRecap(
  log: TrainingLog,
  month: CalendarMonth,
  unit: WeightUnit,
  now: Date,
): MonthRecap {
  const allDays = visitDays(log.sessions, log.legacyCheckIns)
  const days = visitDaysInMonth(allDays, month)
  const visitWeeks = new Set(
    days.map((day) => localDateKey(startOfWeek(dateFromKey(day)))),
  )
  const weekStarts = monthGrid(month.year, month.month).filter(
    (date, i) => i % 7 === 0 && date <= now,
  )
  const workouts = completedWorkouts(log.sessions).filter((workout) =>
    isInMonth(workout.startedAt, month),
  )
  const totals = totalHistory(log.milestones, powerliftingTotal.lifts, unit)
  const next = addMonths(month, 1)

  return {
    visits: days.length,
    previousVisits: visitDaysInMonth(allDays, addMonths(month, -1)).length,
    weeksWithVisit: visitWeeks.size,
    weeks: weekStarts.length,
    workouts: workouts.length,
    secondsTrained: workouts.reduce(
      (sum, workout) => sum + elapsedSeconds(workout, now.getTime()),
      0,
    ),
    milestones: log.milestones
      .filter((milestone) => isInMonth(milestone.achievedAt, month))
      .sort(byDate),
    records: recordsWhenSet(log.milestones),
    goalsCompleted: log.goals.filter(
      (goal) => goal.completedAt !== null && isInMonth(goal.completedAt, month),
    ),
    sbdTotal: {
      start: totalBefore(totals, new Date(month.year, month.month, 1)),
      end: totalBefore(totals, new Date(next.year, next.month, 1)),
    },
  }
}

export interface MilestoneDay {
  row: number
  day: number
  milestones: Milestone[]
  hasRecord: boolean
}

export interface MilestoneTimeline {
  exercises: string[]
  daysInMonth: number
  days: MilestoneDay[]
}

export function milestoneTimeline(
  milestones: Milestone[],
  records: Set<string>,
  month: CalendarMonth,
): MilestoneTimeline {
  const exercises = [
    ...new Set(milestones.map(({ exerciseName }) => exerciseName)),
  ].sort((a, b) => a.localeCompare(b))
  const days = new Map<string, MilestoneDay>()
  for (const milestone of [...milestones].sort(byDate)) {
    const row = exercises.indexOf(milestone.exerciseName)
    const day = new Date(milestone.achievedAt).getDate()
    const key = `${row}-${day}`
    const entry = days.get(key) ?? {
      row,
      day,
      milestones: [],
      hasRecord: false,
    }
    entry.milestones.push(milestone)
    entry.hasRecord ||= records.has(milestone.id)
    days.set(key, entry)
  }
  return {
    exercises,
    daysInMonth: daysInMonth(month),
    days: [...days.values()],
  }
}

export function isEmptyRecap(recap: MonthRecap): boolean {
  return (
    recap.visits === 0 &&
    recap.milestones.length === 0 &&
    recap.goalsCompleted.length === 0
  )
}

export function firstRecapMonth(log: TrainingLog, now: Date): CalendarMonth {
  const dates = [
    firstVisit(visitDays(log.sessions, log.legacyCheckIns)),
    ...log.milestones.map((milestone) => new Date(milestone.achievedAt)),
    ...log.goals.flatMap((goal) =>
      goal.completedAt ? [new Date(goal.completedAt)] : [],
    ),
    now,
  ].filter((date) => date !== null)
  return monthOf(new Date(Math.min(...dates.map((date) => date.getTime()))))
}

export function recapMonth(
  key: string | undefined,
  first: CalendarMonth,
  now: Date,
): CalendarMonth {
  const current = monthOf(now)
  const month = (key && parseMonthKey(key)) || current
  if (monthKey(month) > monthKey(current)) {
    return current
  }
  return monthKey(month) < monthKey(first) ? first : month
}

export function formatCountChange(
  change: number,
  previous: CalendarMonth,
): string {
  const name = formatShortMonth(new Date(previous.year, previous.month, 1))
  if (change === 0) {
    return `Same as ${name}`
  }
  return `${formatSign(change)}${Math.abs(change)} vs ${name}`
}

export function formatTotalChange(
  { start, end }: TotalChange,
  unit: WeightUnit,
): string | undefined {
  if (end === null) {
    return undefined
  }
  if (start === null) {
    return 'First total'
  }
  const change = roundWeight(end - start)
  if (change === 0) {
    return 'No change'
  }
  return `${formatSign(change)}${formatWeight(Math.abs(change), unit)} this month`
}
