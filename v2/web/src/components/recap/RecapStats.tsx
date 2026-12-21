import { StatTile } from '#/components/shared/StatTile'
import { formatCount, formatHours, formatShortMonth } from '#/lib/format'
import { formatCountChange, formatTotalChange, prCount } from '#/lib/recap'
import type { Recap } from '#/lib/recap'
import { addMonths, monthRange } from '#/lib/dates'
import type { CalendarMonth } from '#/lib/dates'
import { formatWeight } from '#/lib/units'
import type { WeightUnit } from '#/types/api'

export function RecapStats({
  recap,
  month,
  unit,
}: {
  recap: Recap
  month: CalendarMonth
  unit: WeightUnit
}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
      <StatTile
        label="Visits"
        value={String(recap.visits)}
        detail={formatCountChange(
          recap.visits - recap.previousVisits,
          formatShortMonth(monthRange(addMonths(month, -1)).start),
        )}
      />
      <StatTile
        label="Weeks with a visit"
        value={`${recap.weeksWithVisit} of ${recap.weeks}`}
      />
      <StatTile
        label="Time trained"
        value={formatHours(recap.secondsTrained)}
        detail={formatCount(recap.workouts, 'workout')}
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
      {recap.sbdTotal.end !== null && (
        <StatTile
          label="SBD total"
          value={formatWeight(recap.sbdTotal.end, unit)}
          detail={formatTotalChange(recap.sbdTotal, unit, 'month')}
        />
      )}
    </div>
  )
}
