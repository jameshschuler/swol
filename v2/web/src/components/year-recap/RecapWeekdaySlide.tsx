import { formatCount, formatWeekdayName } from '#/lib/format'
import { RecapVisitsChart } from './RecapVisitsChart'
import { RecapSlide } from './RecapSlide'
import { slideHeadingClass } from './year-recap-styles'

export function RecapWeekdaySlide({
  visitsByWeekday,
  favoriteWeekday,
}: {
  visitsByWeekday: number[]
  favoriteWeekday: number
}) {
  return (
    <RecapSlide tone="card">
      <p className={slideHeadingClass}>Your gym day is</p>
      <p className="font-heading text-5xl">
        {formatWeekdayName(favoriteWeekday, 'long')}
      </p>
      <p className="text-xl tabular-nums">
        {formatCount(visitsByWeekday[favoriteWeekday], 'visit')}.
      </p>
      <RecapVisitsChart
        bars={visitsByWeekday.map((visits, weekday) => ({
          label: formatWeekdayName(weekday, 'narrow'),
          value: visits,
        }))}
        highlight={favoriteWeekday}
      />
    </RecapSlide>
  )
}
