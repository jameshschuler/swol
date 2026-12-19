import { StatTile } from '#/components/shared/StatTile'
import { formatCount, formatHours } from '#/lib/format'
import { formatCountChange, formatTotalChange } from '#/lib/recap'
import type { MonthRecap } from '#/lib/recap'
import { addMonths } from '#/lib/dates'
import type { CalendarMonth } from '#/lib/dates'
import { formatWeight } from '#/lib/units'
import type { WeightUnit } from '#/types/api'

export function RecapStats({
  recap,
  month,
  unit,
}: {
  recap: MonthRecap
  month: CalendarMonth
  unit: WeightUnit
}) {
  const records = recap.milestones.filter(({ id }) => recap.records.has(id))

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
      <StatTile
        label="Visits"
        value={String(recap.visits)}
        detail={formatCountChange(
          recap.visits - recap.previousVisits,
          addMonths(month, -1),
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
        detail={formatCount(records.length, 'PR')}
      />
      <StatTile
        label="Goals completed"
        value={String(recap.goalsCompleted.length)}
      />
      {recap.sbdTotal.end !== null && (
        <StatTile
          label="SBD total"
          value={formatWeight(recap.sbdTotal.end, unit)}
          detail={formatTotalChange(recap.sbdTotal, unit)}
        />
      )}
    </div>
  )
}
