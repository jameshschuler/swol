import { StatTile } from '#/components/shared/StatTile'
import { formatCount, formatHours } from '#/lib/format'
import { prCount } from '#/lib/recap'
import type { YearRecap } from '#/lib/recap'
import { RecapSlide } from './RecapSlide'
import { slideHeadingClass } from './year-recap-styles'

export function RecapSummarySlide({
  recap,
  year,
}: {
  recap: YearRecap
  year: number
}) {
  return (
    <RecapSlide tone="main">
      <p className={slideHeadingClass}>Your {year} in the gym</p>
      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Visits" value={String(recap.visits)} />
        <StatTile
          label="Weeks with a visit"
          value={`${recap.weeksWithVisit} of ${recap.weeks}`}
        />
        <StatTile
          label="Time trained"
          value={formatHours(recap.secondsTrained)}
        />
        <StatTile
          label="Longest run"
          value={formatCount(recap.longestStreak, 'week')}
        />
        <StatTile
          label="Milestones"
          value={String(recap.milestones.length)}
          detail={formatCount(prCount(recap), 'PR')}
        />
        <StatTile
          label="Goals completed"
          value={String(recap.goalsCompleted.length)}
        />
      </div>
      <p>See you in {year + 1}.</p>
    </RecapSlide>
  )
}
