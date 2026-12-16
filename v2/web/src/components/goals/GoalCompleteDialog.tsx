import type { ReactElement } from 'react'
import { ConfirmDialog } from '#/components/shared/ConfirmDialog'
import { useCompleteGoal } from '#/hooks/useGoalMutations'
import { formatDate } from '#/lib/format'
import { formatLift } from '#/lib/milestones'
import type { Milestone, WeightUnit } from '#/types/api'

export function GoalCompleteDialog({
  goalId,
  target,
  hitBy,
  unit,
  trigger,
}: {
  goalId: string
  target: string
  hitBy: Milestone | null
  unit: WeightUnit
  trigger: (pending: boolean) => ReactElement
}) {
  const completeGoal = useCompleteGoal(goalId)

  return (
    <ConfirmDialog
      title="Mark this goal complete?"
      description={
        hitBy
          ? `${formatLift(hitBy, unit)} on ${formatDate(hitBy.achievedAt)} meets ${target}.`
          : `No logged lift meets ${target} yet. Mark it complete anyway?`
      }
      confirmLabel="Mark complete"
      onConfirm={() => completeGoal.mutate(hitBy?.id ?? null)}
      trigger={trigger(completeGoal.isPending)}
    />
  )
}
