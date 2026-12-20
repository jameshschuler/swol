import { useCountUp } from '#/hooks/useCountUp'
import { formatCount } from '#/lib/format'
import { prCount } from '#/lib/recap'
import type { YearRecap } from '#/lib/recap'
import { RecapSlide } from './RecapSlide'
import { bigNumberClass, slideHeadingClass } from './year-recap-styles'

export function RecapMilestonesSlide({ recap }: { recap: YearRecap }) {
  const milestones = useCountUp(recap.milestones.length)

  return (
    <RecapSlide tone="card">
      <p className={slideHeadingClass}>You logged</p>
      <p className={bigNumberClass}>{Math.round(milestones)}</p>
      <p className="text-xl">
        {recap.milestones.length === 1 ? 'milestone' : 'milestones'}, with{' '}
        {formatCount(prCount(recap), 'PR')}.
      </p>
      {recap.topExercise && (
        <p className="min-w-0">
          Most logged:{' '}
          <span className="font-heading">{recap.topExercise.name}</span>,{' '}
          {formatCount(recap.topExercise.count, 'time')}.
        </p>
      )}
    </RecapSlide>
  )
}
