import { formatDate } from '#/lib/format'
import { formatLift } from '#/lib/milestones'
import type { MilestoneDay } from '#/lib/recap'
import type { WeightUnit } from '#/types/api'

export function RecapMilestoneTooltip({
  day,
  unit,
}: {
  day: MilestoneDay | undefined
  unit: WeightUnit
}) {
  if (!day) {
    return null
  }
  const [first] = day.milestones

  return (
    <div className="grid gap-1 rounded-base border-2 border-border bg-secondary-background px-2.5 py-1.5 text-xs">
      <p className="font-heading">{first.exerciseName}</p>
      <p>{formatDate(first.achievedAt)}</p>
      {day.milestones.map((milestone) => (
        <p key={milestone.id} className="tabular-nums">
          {formatLift(milestone, unit)}
        </p>
      ))}
    </div>
  )
}
