import { Link } from '@tanstack/react-router'
import {
  stretchedLinkClass,
  stretchedLinkRowClass,
} from '#/components/shared/stretched-link-styles'
import { formatCount, formatDate } from '#/lib/format'
import { formatLift, latestMilestone } from '#/lib/milestones'
import type { ExerciseMilestones } from '#/lib/milestones'
import { cn } from '#/lib/utils'
import type { WeightUnit } from '#/types/api'

export function MilestoneIndexRow({
  variation,
  unit,
}: {
  variation: ExerciseMilestones
  unit: WeightUnit
}) {
  return (
    <li
      className={cn(
        'flex flex-col gap-1 rounded-base border-2 border-border bg-secondary-background p-3',
        stretchedLinkRowClass,
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <Link
          to="/exercises/$exerciseId"
          params={{ exerciseId: variation.exerciseId }}
          className={cn('min-w-0 truncate font-heading', stretchedLinkClass)}
        >
          {variation.exerciseName}
        </Link>
        <p className="font-heading text-sm whitespace-nowrap tabular-nums">
          {formatLift(variation.best, unit)}
        </p>
      </div>
      <p className="text-sm tabular-nums">
        {formatCount(variation.milestones.length, 'milestone')} · Last{' '}
        {formatDate(latestMilestone(variation).achievedAt)}
      </p>
    </li>
  )
}
