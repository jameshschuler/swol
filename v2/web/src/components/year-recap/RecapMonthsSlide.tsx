import { formatCount, formatMonthName } from '#/lib/format'
import type { VisitCount } from '#/lib/stats'
import { RecapVisitsChart } from './RecapVisitsChart'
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
      <RecapVisitsChart
        bars={visitsByMonth.map(({ start, visits }) => ({
          label: formatMonthName(start, 'narrow'),
          value: visits,
        }))}
        highlight={busiestMonth}
      />
    </RecapSlide>
  )
}
