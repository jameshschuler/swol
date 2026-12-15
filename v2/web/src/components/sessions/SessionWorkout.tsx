import { useSuspenseQuery } from '@tanstack/react-query'
import { WorkoutExerciseList } from '#/components/programs/WorkoutExerciseList'
import { programDayOf } from '#/lib/program-days'
import { workoutFor } from '#/lib/program-plan'
import { programsQuery } from '#/lib/queries'
import type { WorkoutSession } from '#/types/api'

export function SessionWorkout({ session }: { session: WorkoutSession }) {
  const { data: programs } = useSuspenseQuery(programsQuery)
  const tag = programDayOf(session)
  const program = programs.find(({ id }) => id === tag?.programId)
  const workout =
    tag && program ? workoutFor(program.plan, tag.week, tag.day) : undefined

  if (!workout) {
    return null
  }
  return (
    <section className="flex flex-col gap-2">
      <h3 className="truncate font-heading">{workout.name}</h3>
      <WorkoutExerciseList exercises={workout.exercises} />
    </section>
  )
}
