import { Badge } from '#/components/ui/badge'
import { formatDate } from '#/lib/format'
import { formatLift, formatRpe } from '#/lib/milestones'
import type { PersonalRecord } from '#/lib/milestones'
import type { Milestone, WeightUnit } from '#/types/api'
import { MilestoneActions } from './MilestoneActions'

export function MilestoneRow({
  milestone,
  unit,
  record,
}: {
  milestone: Milestone
  unit: WeightUnit
  record: PersonalRecord | undefined
}) {
  return (
    <li
      id={`milestone-${milestone.id}`}
      className="flex scroll-mt-20 flex-col gap-1 rounded-base border-2 border-border bg-secondary-background p-3"
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-heading">
            <span className="whitespace-nowrap tabular-nums">
              {formatLift(milestone, unit)}
            </span>
            {record && (
              <Badge variant="main">
                {record === 'weight' ? 'Weight PR' : 'Rep PR'}
              </Badge>
            )}
          </p>
          <p className="text-sm whitespace-nowrap tabular-nums">
            {formatDate(milestone.achievedAt)}
            {milestone.rpe !== null && ` · ${formatRpe(milestone.rpe)}`}
          </p>
        </div>
        <MilestoneActions milestone={milestone} />
      </div>
      {milestone.note && (
        <p className="text-sm break-words">{milestone.note}</p>
      )}
    </li>
  )
}
