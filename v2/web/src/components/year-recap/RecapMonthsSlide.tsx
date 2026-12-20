import { formatCount, formatMonthName } from '#/lib/format'
import type { VisitCount } from '#/lib/stats'
import { RecapMonthsChart } from './RecapMonthsChart'
import { RecapSlide } from './RecapSlide'
import { slideHeadingClass } from './year-recap-styles'

export function RecapMonthsSlide({
  visitsByMonth,
  busiestMonth,
}: {
  visitsByMonth: VisitCount[]
  busiestMonth: number
}) {
  return (
    <RecapSlide tone="card">
      <p className={slideHeadingClass}>Your busiest month was</p>
      <p className="font-heading text-5xl">
        {formatMonthName(visitsByMonth[busiestMonth].start, 'long')}
      </p>
      <p className="text-xl tabular-nums">
        {formatCount(visitsByMonth[busiestMonth].visits, 'visit')}.
      </p>
      <RecapMonthsChart
        visitsByMonth={visitsByMonth}
        busiestMonth={busiestMonth}
      />
    </RecapSlide>
  )
}
