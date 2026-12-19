import { ChevronLeft, ChevronRight } from 'lucide-react'
import { addMonths, formatMonth, monthKey } from '#/lib/dates'
import type { CalendarMonth } from '#/lib/dates'
import { RecapMonthButton } from './RecapMonthButton'

export function RecapMonthNav({
  month,
  first,
  current,
}: {
  month: CalendarMonth
  first: CalendarMonth
  current: CalendarMonth
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <RecapMonthButton
        month={addMonths(month, -1)}
        label="Previous month"
        disabled={monthKey(month) <= monthKey(first)}
      >
        <ChevronLeft />
      </RecapMonthButton>
      <h2 className="min-w-0 truncate font-heading text-xl">
        {formatMonth(month)}
      </h2>
      <RecapMonthButton
        month={addMonths(month, 1)}
        label="Next month"
        disabled={monthKey(month) >= monthKey(current)}
      >
        <ChevronRight />
      </RecapMonthButton>
    </div>
  )
}
