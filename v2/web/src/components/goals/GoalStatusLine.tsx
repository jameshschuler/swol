import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Progress } from '#/components/ui/progress'
import { formatDate } from '#/lib/format'
import { formatGoalTarget, goalPercent, goalStatus } from '#/lib/goals'
import type { GoalWithProgress } from '#/lib/goals'
import type { WeightUnit } from '#/types/api'
import { GoalCompleteDialog } from './GoalCompleteDialog'

export function GoalStatusLine({
  goal,
  progress,
  unit,
}: GoalWithProgress & { unit: WeightUnit }) {
  const target = formatGoalTarget(goal, unit)

  if (progress.hitBy) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="flex min-w-0 items-center gap-2 text-sm">
          <Badge variant="main">Hit</Badge>
          <span className="truncate">
            {formatDate(progress.hitBy.achievedAt)}
          </span>
        </p>
        <GoalCompleteDialog
          goalId={goal.id}
          target={target}
          hitBy={progress.hitBy}
          unit={unit}
          trigger={(pending) => (
            <Button size="sm" disabled={pending}>
              Mark complete
            </Button>
          )}
        />
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <Progress
        value={goalPercent(goal, progress)}
        aria-label={`${goal.exerciseName}: progress toward ${target} since you set this goal`}
        className="min-w-0 flex-1"
      />
      <p className="text-sm whitespace-nowrap tabular-nums">
        {goalStatus(goal, progress, unit)}
      </p>
    </div>
  )
}
