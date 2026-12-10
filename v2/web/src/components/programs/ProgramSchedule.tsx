import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { useProgramBuilderContext } from '#/contexts/program-builder-context'

export function ProgramSchedule() {
  const { shown } = useProgramBuilderContext()
  const nameOf = (workoutId: string) =>
    shown.plan.workouts.find(({ id }) => id === workoutId)?.name ?? 'Open'

  return (
    <Card>
      <CardHeader>
        <CardTitle>Schedule</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {shown.plan.schedule.map((row, weekIndex) => (
          <div key={weekIndex} className="flex flex-col gap-1">
            <h3 className="font-heading tabular-nums">Week {weekIndex + 1}</h3>
            <ol className="grid gap-1 text-sm sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
              {row.map((workoutId, dayIndex) => (
                <li key={dayIndex} className="flex min-w-0 gap-2">
                  <span className="font-heading tabular-nums">
                    D{dayIndex + 1}
                  </span>
                  <span className="truncate">{nameOf(workoutId)}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}
