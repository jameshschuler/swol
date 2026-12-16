import { GoalCompleteButton } from '#/components/goals/GoalCompleteButton'
import { Badge } from '#/components/ui/badge'
import { Progress } from '#/components/ui/progress'
import { formatGoalTarget, goalPercent, goalStatus } from '#/lib/goals'
import type { GoalWithProgress } from '#/lib/goals'
import type { WeightUnit } from '#/types/api'

export function DashboardGoalRow({
  goal,
  progress,
  unit,
}: GoalWithProgress & { unit: WeightUnit }) {
  const target = formatGoalTarget(goal, unit)

  return (
    <li className="flex flex-col gap-2 rounded-base border-2 border-border bg-secondary-background p-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate font-heading">{goal.exerciseName}</p>
        <p className="text-sm whitespace-nowrap tabular-nums">{target}</p>
      </div>
      {progress.hitBy ? (
        <div className="flex items-center justify-between gap-3">
          <Badge className="bg-main text-main-foreground">Hit</Badge>
          <GoalCompleteButton
            goalId={goal.id}
            target={target}
            hitBy={progress.hitBy}
            unit={unit}
            label="Mark complete"
          />
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <Progress
            value={goalPercent(goal, progress)}
            aria-label={`Progress toward ${goal.exerciseName} ${target}`}
            className="min-w-0 flex-1"
          />
          <p className="text-sm whitespace-nowrap tabular-nums">
            {goalStatus(goal, progress, unit)}
          </p>
        </div>
      )}
    </li>
  )
}
