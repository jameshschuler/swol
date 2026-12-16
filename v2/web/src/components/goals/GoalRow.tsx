import { Check, Trophy } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { formatDate } from '#/lib/format'
import { formatGoalTarget } from '#/lib/goals'
import type { GoalProgress } from '#/lib/goals'
import { formatLift } from '#/lib/milestones'
import { cn } from '#/lib/utils'
import type { Goal, WeightUnit } from '#/types/api'
import { GoalCompleteDialog } from './GoalCompleteDialog'
import { GoalReopenButton } from './GoalReopenButton'
import { GoalRowActions } from './GoalRowActions'
import { GoalStatusLine } from './GoalStatusLine'

const rowClass = 'flex flex-col gap-2 rounded-base border-2 border-border p-3'

export function GoalRow({
  goal,
  progress,
  unit,
}: {
  goal: Goal
  progress: GoalProgress
  unit: WeightUnit
}) {
  const target = formatGoalTarget(goal, unit)
  const { hitBy, completedBy } = progress

  if (goal.completedAt) {
    return (
      <li className={cn(rowClass, 'bg-main text-main-foreground')}>
        <div className="flex items-center gap-3">
          <Trophy className="size-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-heading whitespace-nowrap tabular-nums">
              {target}
            </p>
            <p className="text-sm">
              {formatDate(goal.completedAt)}
              {completedBy && ` · ${formatLift(completedBy, unit)}`}
            </p>
          </div>
          <GoalRowActions
            goal={goal}
            primaryAction={<GoalReopenButton goalId={goal.id} />}
          />
        </div>
      </li>
    )
  }

  return (
    <li
      id={`goal-${goal.id}`}
      className={cn(rowClass, 'scroll-mt-20 bg-secondary-background')}
    >
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 font-heading whitespace-nowrap tabular-nums">
          {target}
        </p>
        <GoalRowActions
          goal={goal}
          primaryAction={
            !hitBy && (
              <GoalCompleteDialog
                goalId={goal.id}
                target={target}
                hitBy={null}
                unit={unit}
                trigger={(pending) => (
                  <Button
                    variant="neutral"
                    size="icon-sm"
                    aria-label="Mark goal complete"
                    title="Mark complete"
                    disabled={pending}
                  >
                    <Check />
                  </Button>
                )}
              />
            )
          }
        />
      </div>
      <GoalStatusLine goal={goal} progress={progress} unit={unit} />
    </li>
  )
}
