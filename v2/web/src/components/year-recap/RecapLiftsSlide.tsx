import { StatTile } from '#/components/shared/StatTile'
import { useCountUp } from '#/hooks/useCountUp'
import { formatShortDate } from '#/lib/format'
import { displayWeight, formatLift } from '#/lib/milestones'
import { formatTotalChange } from '#/lib/recap'
import type { YearRecap } from '#/lib/recap'
import { formatWeight } from '#/lib/units'
import { cn } from '#/lib/utils'
import type { WeightUnit } from '#/types/api'
import { RecapSlide } from './RecapSlide'
import { bigNumberClass, slideHeadingClass } from './year-recap-styles'

export function RecapLiftsSlide({
  recap: { heaviestLift, sbdTotal },
  unit,
}: {
  recap: YearRecap
  unit: WeightUnit
}) {
  const weight = useCountUp(
    heaviestLift ? displayWeight(heaviestLift, unit) : 0,
  )

  return (
    <RecapSlide tone="main">
      {heaviestLift && (
        <>
          <p className={slideHeadingClass}>Your heaviest lift</p>
          <p className={cn(bigNumberClass, 'text-6xl')}>
            {formatWeight(weight, unit)}
          </p>
          <div className="min-w-0">
            <p className="truncate font-heading text-xl">
              {heaviestLift.exerciseName}
            </p>
            <p className="tabular-nums">
              {formatLift(heaviestLift, unit)} on{' '}
              {formatShortDate(new Date(heaviestLift.achievedAt))}
            </p>
          </div>
        </>
      )}
      {sbdTotal.end !== null && (
        <StatTile
          label="SBD total"
          value={formatWeight(sbdTotal.end, unit)}
          detail={formatTotalChange(sbdTotal, unit, 'year')}
        />
      )}
    </RecapSlide>
  )
}
