import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { formatDate } from '#/lib/format'
import { formatGoalTarget } from '#/lib/goals'
import type { Goal, WeightUnit } from '#/types/api'

export function RecapGoals({
  goals,
  unit,
}: {
  goals: Goal[]
  unit: WeightUnit
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Goals completed</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2">
          {goals.map((goal) => (
            <li
              key={goal.id}
              className="flex items-baseline justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="truncate font-heading">{goal.exerciseName}</p>
                {goal.completedAt && (
                  <p className="text-sm">{formatDate(goal.completedAt)}</p>
                )}
              </div>
              <p className="text-sm whitespace-nowrap tabular-nums">
                {formatGoalTarget(goal, unit)}
              </p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
