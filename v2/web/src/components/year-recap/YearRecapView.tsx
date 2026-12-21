import { useCallback } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, getRouteApi, useNavigate } from '@tanstack/react-router'
import { PageHeader } from '#/components/shared/PageHeader'
import { Button } from '#/components/ui/button'
import { monthKey } from '#/lib/dates'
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
  recapMonth,
  recapYear,
  yearRecap,
  yearRecapSlides,
} from '#/lib/recap'
import { RecapStory } from './RecapStory'
import { YearRecapSlideContent } from './YearRecapSlideContent'

const route = getRouteApi('/_app/recap_/$year')

export function YearRecapView() {
  const { year: key } = route.useParams()
  const navigate = useNavigate()
  const { data: me } = useSuspenseQuery(meQuery)
  const { data: sessions } = useSuspenseQuery(sessionsQuery)
  const { data: legacyCheckIns } = useSuspenseQuery(legacyCheckInsQuery)
  const { data: milestones } = useSuspenseQuery(milestonesQuery)
  const { data: goals } = useSuspenseQuery(goalsQuery)
  const log = { sessions, legacyCheckIns, milestones, goals }
  const now = new Date()
  const first = firstRecapMonth(log, now)
  const year = recapYear(key, first.year, now)
  const recap = yearRecap(log, year, me.weightUnit, now)
  const backMonth = monthKey(
    recapMonth(monthKey({ year, month: 11 }), first, now),
  )
  const close = useCallback(() => {
    navigate({ to: '/recap', search: { month: backMonth } })
  }, [navigate, backMonth])

  if (isEmptyRecap(recap)) {
    return (
      <>
        <PageHeader title={`${year} recap`} />
        <div className="flex flex-col items-start gap-4">
          <p>Nothing logged in {year} yet.</p>
          <Button
            variant="neutral"
            nativeButton={false}
            render={<Link to="/recap" search={{ month: backMonth }} />}
          >
            Back to recap
          </Button>
        </div>
      </>
    )
  }

  return (
    <RecapStory
      label={`Your ${year} recap`}
      slides={yearRecapSlides(recap).map((slide) => (
        <YearRecapSlideContent
          key={slide.kind}
          slide={slide}
          recap={recap}
          year={year}
          unit={me.weightUnit}
        />
      ))}
      onClose={close}
    />
  )
}
