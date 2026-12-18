import { Link } from '@tanstack/react-router'
import { GoalStatusLine } from '#/components/goals/GoalStatusLine'
import { formatGoalTarget } from '#/lib/goals'
import type { GoalWithProgress } from '#/lib/goals'
import type { WeightUnit } from '#/types/api'
import { cn } from '#/lib/utils'
import {
  stretchedLinkClass,
  stretchedLinkRowClass,
} from '#/components/shared/stretched-link-styles'

export function DashboardGoalRow({
  goal,
  progress,
  unit,
}: GoalWithProgress & { unit: WeightUnit }) {
  return (
    <li
      className={cn(
        'flex flex-col gap-2 rounded-base border-2 border-border bg-secondary-background p-3',
        stretchedLinkRowClass,
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <Link
          to="/goals"
          hash={`goal-${goal.id}`}
          className={cn('min-w-0 truncate font-heading', stretchedLinkClass)}
        >
          {goal.exerciseName}
        </Link>
        <p className="text-sm whitespace-nowrap tabular-nums">
          {formatGoalTarget(goal, unit)}
        </p>
      </div>
      <GoalStatusLine goal={goal} progress={progress} unit={unit} />
    </li>
  )
}
