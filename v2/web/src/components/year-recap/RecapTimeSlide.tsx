import { useCountUp } from '#/hooks/useCountUp'
import { formatCount, formatHours } from '#/lib/format'
import type { YearRecap } from '#/lib/recap'
import { RecapSlide } from './RecapSlide'
import { bigNumberClass, slideHeadingClass } from './year-recap-styles'

export function RecapTimeSlide({ recap }: { recap: YearRecap }) {
  const seconds = useCountUp(recap.secondsTrained)

  return (
    <RecapSlide tone="plain">
      <p className={slideHeadingClass}>You trained for</p>
      <p className={bigNumberClass}>{formatHours(seconds)}</p>
      <p className="text-xl tabular-nums">
        across {formatCount(recap.workouts, 'workout')}.
      </p>
    </RecapSlide>
  )
}
