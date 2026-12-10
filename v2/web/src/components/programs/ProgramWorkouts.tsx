import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { useProgramBuilderContext } from '#/contexts/program-builder-context'
import { WorkoutExerciseList } from './WorkoutExerciseList'

export function ProgramWorkouts() {
  const { shown } = useProgramBuilderContext()

  if (shown.plan.workouts.length === 0) {
    return <p>No workouts in this program yet.</p>
  }
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-xl">Workouts</h2>
      <div className="grid gap-3 md:grid-cols-2">
        {shown.plan.workouts.map((workout) => (
          <Card key={workout.id}>
            <CardHeader>
              <CardTitle className="truncate">{workout.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <WorkoutExerciseList exercises={workout.exercises} />
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  )
}
