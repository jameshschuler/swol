import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, getRouteApi } from '@tanstack/react-router'
import { Play } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { formatMonth, monthOf } from '#/lib/dates'
import {
  goalsQuery,
  legacyCheckInsQuery,
  meQuery,
  milestonesQuery,
  sessionsQuery,
} from '#/lib/queries'
import {
  firstRecapMonth,
  isEmptyRecap,
  milestoneTimeline,
  monthRecap,
  recapMonth,
} from '#/lib/recap'
import { RecapGoals } from './RecapGoals'
import { RecapMilestonesChart } from './RecapMilestonesChart'
import { RecapMonthNav } from './RecapMonthNav'
import { RecapStats } from './RecapStats'

const route = getRouteApi('/_app/recap')

export function RecapView() {
  const { month: key } = route.useSearch()
  const { data: me } = useSuspenseQuery(meQuery)
  const { data: sessions } = useSuspenseQuery(sessionsQuery)
  const { data: legacyCheckIns } = useSuspenseQuery(legacyCheckInsQuery)
  const { data: milestones } = useSuspenseQuery(milestonesQuery)
  const { data: goals } = useSuspenseQuery(goalsQuery)
  const log = { sessions, legacyCheckIns, milestones, goals }
  const unit = me.weightUnit
  const now = new Date()
  const first = firstRecapMonth(log, now)
  const month = recapMonth(key, first, now)
  const recap = monthRecap(log, month, unit, now)

  return (
    <div className="flex flex-col gap-4">
      <RecapMonthNav month={month} first={first} current={monthOf(now)} />
      <Button
        className="self-start"
        nativeButton={false}
        render={
          <Link to="/recap/$year" params={{ year: String(month.year) }} />
        }
      >
        <Play />
        Your {month.year} recap
      </Button>
      {isEmptyRecap(recap) ? (
        <p>Nothing logged in {formatMonth(month)}.</p>
      ) : (
        <>
          <RecapStats recap={recap} month={month} unit={unit} />
          {recap.milestones.length > 0 && (
            <RecapMilestonesChart
              timeline={milestoneTimeline(
                recap.milestones,
                recap.records,
                month,
              )}
              unit={unit}
            />
          )}
          {recap.goalsCompleted.length > 0 && (
            <RecapGoals goals={recap.goalsCompleted} unit={unit} />
          )}
        </>
      )}
    </div>
  )
}
