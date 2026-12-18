import { formatCount, formatList } from './format'
import type { Exercise, Goal, Milestone } from '#/types/api'

export function baseExercises(exercises: Exercise[]): Exercise[] {
  return exercises.filter((exercise) => exercise.baseExerciseId === null)
}

export function ownExercises(exercises: Exercise[]): Exercise[] {
  return exercises.filter((exercise) => exercise.userId !== null)
}

export function sharedExercises(exercises: Exercise[]): Exercise[] {
  return exercises.filter((exercise) => exercise.userId === null)
}

export function hiddenLast(exercises: Exercise[]): Exercise[] {
  return [...exercises].sort((a, b) => Number(a.hidden) - Number(b.hidden))
}

export function pickableExercises(
  exercises: Exercise[],
  selectedId: string | null,
): Exercise[] {
  return exercises.filter(
    (exercise) => !exercise.hidden || exercise.id === selectedId,
  )
}

export interface PickerGroups {
  mostUsed: Exercise[]
  rest: Exercise[]
}

export function pickerGroups(
  exercises: Exercise[],
  milestones: Milestone[],
  limit: number,
): PickerGroups {
  const counts = new Map<string, number>()
  for (const { exerciseId } of milestones) {
    counts.set(exerciseId, (counts.get(exerciseId) ?? 0) + 1)
  }
  const byName = [...exercises].sort(
    (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  )
  const mostUsed = byName
    .filter(({ id }) => counts.has(id))
    .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0))
    .slice(0, limit)
  const mostUsedIds = new Set(mostUsed.map(({ id }) => id))
  return { mostUsed, rest: byName.filter(({ id }) => !mostUsedIds.has(id)) }
}

export function hasVariations(
  exerciseId: string,
  exercises: Exercise[],
): boolean {
  return exercises.some((exercise) => exercise.baseExerciseId === exerciseId)
}

export function exerciseUsage(
  exerciseId: string,
  milestones: Milestone[],
  goals: Goal[],
): string | null {
  const count = (items: { exerciseId: string }[], noun: string) => {
    const n = items.filter((item) => item.exerciseId === exerciseId).length
    return n === 0 ? [] : [formatCount(n, noun)]
  }
  const uses = [...count(milestones, 'milestone'), ...count(goals, 'goal')]
  return uses.length === 0 ? null : `Used by ${formatList(uses)}`
}
