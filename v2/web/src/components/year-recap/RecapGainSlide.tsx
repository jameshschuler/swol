import { useCountUp } from '#/hooks/useCountUp'
import type { StrengthGain } from '#/lib/recap'
import { formatWeight } from '#/lib/units'
import { cn } from '#/lib/utils'
import type { WeightUnit } from '#/types/api'
import { RecapSlide } from './RecapSlide'
import { bigNumberClass, slideHeadingClass } from './year-recap-styles'

export function RecapGainSlide({
  gain: { exerciseName, start, end },
  unit,
}: {
  gain: StrengthGain
  unit: WeightUnit
}) {
  const gain = useCountUp(end - start)

  return (
    <RecapSlide tone="plain">
      <p className={slideHeadingClass}>You got stronger</p>
      <p className="min-w-0 truncate font-heading text-3xl">{exerciseName}</p>
      <p className={cn(bigNumberClass, 'text-6xl')}>
        +{formatWeight(gain, unit)}
      </p>
      <p className="text-xl tabular-nums">
        estimated 1RM, from {formatWeight(start, unit)} to{' '}
        {formatWeight(end, unit)}.
      </p>
    </RecapSlide>
  )
}
