import { useCountUp } from '#/hooks/useCountUp'
import { formatCountChange } from '#/lib/recap'
import type { YearRecap } from '#/lib/recap'
import { RecapSlide } from './RecapSlide'
import { bigNumberClass, slideHeadingClass } from './year-recap-styles'

export function RecapVisitsSlide({
  recap,
  year,
}: {
  recap: YearRecap
  year: number
}) {
  const visits = useCountUp(recap.visits)

  return (
    <RecapSlide tone="plain">
      <p className={slideHeadingClass}>You showed up</p>
      <p className={bigNumberClass}>{Math.round(visits)}</p>
      <p className="text-xl">
        {recap.visits === 1 ? 'day' : 'days'} in {year}.
      </p>
      {recap.previousVisits > 0 && (
        <p className="tabular-nums">
          {formatCountChange(
            recap.visits - recap.previousVisits,
            String(year - 1),
          )}
        </p>
      )}
    </RecapSlide>
  )
}
