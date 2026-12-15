import { useSuspenseQuery } from '@tanstack/react-query'
import { Badge } from '#/components/ui/badge'
import { exercisesQuery } from '#/lib/queries'
import type { PlanExercise } from '#/types/api'

export function WorkoutExerciseList({
  exercises,
}: {
  exercises: PlanExercise[]
}) {
  const { data: allExercises } = useSuspenseQuery(exercisesQuery)
  const nameOf = (exerciseId: string) =>
    allExercises.find(({ id }) => id === exerciseId)?.name ?? 'Deleted exercise'

  return (
    <ul className="flex flex-col gap-1">
      {exercises.map((exercise, index) => (
        <li key={index} className="flex min-w-0 items-start gap-2 text-sm">
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <span className="truncate">{nameOf(exercise.exerciseId)}</span>
            {exercise.mainLift && <Badge className="shrink-0">Main</Badge>}
          </span>
          <span className="max-w-[60%] min-w-0 text-right break-words tabular-nums">
            {exercise.prescription}
          </span>
        </li>
      ))}
    </ul>
  )
}
