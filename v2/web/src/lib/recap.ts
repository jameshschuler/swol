import {
  addMonths,
  dateFromKey,
  daysInMonth,
  isInRange,
  localDateKey,
  monthKey,
  monthOf,
  monthRange,
  parseMonthKey,
  startOfWeek,
  weekStartsInRange,
  yearRange,
} from './dates'
import type { CalendarMonth, DateRange } from './dates'
import { formatSign } from './format'
import { recordsWhenSet } from './milestones'
import { elapsedSeconds } from './sessions'
import {
  completedWorkouts,
  firstVisit,
  visitDays,
  visitDaysInRange,
  visitsPerMonth,
  weekStreaks,
} from './stats'
import type { VisitCount } from './stats'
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

export interface Recap {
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

export interface ExerciseCount {
  name: string
  count: number
}

export interface YearRecap extends Recap {
  visitsByMonth: VisitCount[]
  busiestMonth: number | null
  longestStreak: number
  topExercise: ExerciseCount | null
  heaviestLift: Milestone | null
}

const byDate = (a: { achievedAt: string }, b: { achievedAt: string }) =>
  Date.parse(a.achievedAt) - Date.parse(b.achievedAt)

function totalBefore(points: TotalPoint[], date: Date): number | null {
  const before = points.filter(
    (point) => Date.parse(point.achievedAt) < date.getTime(),
  )
  return before.at(-1)?.total ?? null
}

function periodRecap(
  log: TrainingLog,
  allDays: Set<string>,
  range: DateRange,
  previous: DateRange,
  unit: WeightUnit,
  now: Date,
): Recap {
  const days = visitDaysInRange(allDays, range)
  const visitWeeks = new Set(
    days.map((day) => localDateKey(startOfWeek(dateFromKey(day)))),
  )
  const workouts = completedWorkouts(log.sessions).filter((workout) =>
    isInRange(workout.startedAt, range),
  )
  const totals = totalHistory(log.milestones, powerliftingTotal.lifts, unit)

  return {
    visits: days.length,
    previousVisits: visitDaysInRange(allDays, previous).length,
    weeksWithVisit: visitWeeks.size,
    weeks: weekStartsInRange(range, now).length,
    workouts: workouts.length,
    secondsTrained: workouts.reduce(
      (sum, workout) => sum + elapsedSeconds(workout, now.getTime()),
      0,
    ),
    milestones: log.milestones
      .filter((milestone) => isInRange(milestone.achievedAt, range))
      .sort(byDate),
    records: recordsWhenSet(log.milestones),
    goalsCompleted: log.goals.filter(
      (goal) => goal.completedAt !== null && isInRange(goal.completedAt, range),
    ),
    sbdTotal: {
      start: totalBefore(totals, range.start),
      end: totalBefore(totals, range.end),
    },
  }
}

export function monthRecap(
  log: TrainingLog,
  month: CalendarMonth,
  unit: WeightUnit,
  now: Date,
): Recap {
  return periodRecap(
    log,
    visitDays(log.sessions, log.legacyCheckIns),
    monthRange(month),
    monthRange(addMonths(month, -1)),
    unit,
    now,
  )
}

function busiestMonth(visitsByMonth: VisitCount[]): number | null {
  const counts = visitsByMonth.map(({ visits }) => visits)
  const most = Math.max(...counts)
  return most > 0 ? counts.indexOf(most) : null
}

function topExercise(milestones: Milestone[]): ExerciseCount | null {
  const counts = new Map<string, number>()
  for (const { exerciseName } of milestones) {
    counts.set(exerciseName, (counts.get(exerciseName) ?? 0) + 1)
  }
  return (
    [...counts]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .at(0) ?? null
  )
}

function heaviestLift(milestones: Milestone[]): Milestone | null {
  const heaviest = milestones.reduce<Milestone | null>(
    (best, milestone) =>
      best && best.weightKg >= milestone.weightKg ? best : milestone,
    null,
  )
  return heaviest && heaviest.weightKg > 0 ? heaviest : null
}

export function yearRecap(
  log: TrainingLog,
  year: number,
  unit: WeightUnit,
  now: Date,
): YearRecap {
  const range = yearRange(year)
  const allDays = visitDays(log.sessions, log.legacyCheckIns)
  const recap = periodRecap(log, allDays, range, yearRange(year - 1), unit, now)
  const visitsByMonth = visitsPerMonth(allDays, new Date(year, 11, 1), 12)

  return {
    ...recap,
    visitsByMonth,
    busiestMonth: busiestMonth(visitsByMonth),
    longestStreak: weekStreaks(new Set(visitDaysInRange(allDays, range)), now)
      .longest,
    topExercise: topExercise(recap.milestones),
    heaviestLift: heaviestLift(recap.milestones),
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

export function prCount(recap: Recap): number {
  return recap.milestones.filter(({ id }) => recap.records.has(id)).length
}

export function isEmptyRecap(recap: Recap): boolean {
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

const yearPattern = /^\d{4}$/

export function recapYear(key: string, first: number, now: Date): number {
  const current = now.getFullYear()
  const year = yearPattern.test(key) ? Number(key) : current
  return Math.min(Math.max(year, first), current)
}

export type YearRecapSlide =
  | 'intro'
  | 'visits'
  | 'months'
  | 'weeks'
  | 'time'
  | 'milestones'
  | 'lifts'
  | 'goals'
  | 'summary'

export function yearRecapSlides(recap: YearRecap): YearRecapSlide[] {
  const shown: [YearRecapSlide, boolean][] = [
    ['intro', true],
    ['visits', recap.visits > 0],
    ['months', recap.busiestMonth !== null],
    ['weeks', recap.visits > 0],
    ['time', recap.workouts > 0],
    ['milestones', recap.milestones.length > 0],
    ['lifts', recap.heaviestLift !== null || recap.sbdTotal.end !== null],
    ['goals', recap.goalsCompleted.length > 0],
    ['summary', true],
  ]
  return shown.filter(([, show]) => show).map(([slide]) => slide)
}

export function formatCountChange(change: number, previous: string): string {
  if (change === 0) {
    return `Same as ${previous}`
  }
  return `${formatSign(change)}${Math.abs(change)} vs ${previous}`
}

export function formatTotalChange(
  { start, end }: TotalChange,
  unit: WeightUnit,
  period: 'month' | 'year',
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
  return `${formatSign(change)}${formatWeight(Math.abs(change), unit)} this ${period}`
}
