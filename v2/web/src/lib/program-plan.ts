import type { PlanWeek, PlanWorkout, ProgramPlan } from '#/types/api'

const emptyWeek: PlanWeek = { topSet: '', backOff: '', focus: '' }

const resized = <T>(items: T[], length: number, fill: () => T): T[] =>
  Array.from({ length }, (_, index) => items.at(index) ?? fill())

export function normalizePlan(
  plan: Partial<ProgramPlan>,
  weeks: number,
  daysPerWeek: number,
): ProgramPlan {
  const workouts = plan.workouts ?? []
  const ids = new Set(workouts.map(({ id }) => id))
  return {
    notes: plan.notes ?? '',
    workouts,
    progression: resized(plan.progression ?? [], weeks, () => emptyWeek),
    schedule: resized(plan.schedule ?? [], weeks, () => []).map((row) =>
      resized(row, daysPerWeek, () => '').map((id) => (ids.has(id) ? id : '')),
    ),
  }
}

export function workoutFor(
  plan: Partial<ProgramPlan>,
  week: number,
  day: number,
): PlanWorkout | undefined {
  const id = plan.schedule?.[week - 1]?.[day - 1]
  return plan.workouts?.find((workout) => workout.id === id)
}

export function hasProgression(plan: ProgramPlan): boolean {
  return plan.progression.some(
    (week) => week.topSet !== '' || week.backOff !== '' || week.focus !== '',
  )
}
