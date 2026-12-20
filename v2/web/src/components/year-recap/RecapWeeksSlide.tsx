import { useCountUp } from '#/hooks/useCountUp'
import { formatCount } from '#/lib/format'
import type { YearRecap } from '#/lib/recap'
import { RecapSlide } from './RecapSlide'
import { bigNumberClass, slideHeadingClass } from './year-recap-styles'

export function RecapWeeksSlide({ recap }: { recap: YearRecap }) {
  const weeks = useCountUp(recap.weeksWithVisit)

  return (
    <RecapSlide tone="main">
      <p className={slideHeadingClass}>You trained in</p>
      <p className={bigNumberClass}>{Math.round(weeks)}</p>
      <p className="text-xl tabular-nums">of {recap.weeks} weeks.</p>
      {recap.longestStreak > 1 && (
        <p className="tabular-nums">
          Your longest run was {formatCount(recap.longestStreak, 'week')} in a
          row.
        </p>
      )}
    </RecapSlide>
  )
}
