import type { YearRecap, YearRecapSlide } from '#/lib/recap'
import type { WeightUnit } from '#/types/api'
import { RecapGoalsSlide } from './RecapGoalsSlide'
import { RecapIntroSlide } from './RecapIntroSlide'
import { RecapLiftsSlide } from './RecapLiftsSlide'
import { RecapMilestonesSlide } from './RecapMilestonesSlide'
import { RecapMonthsSlide } from './RecapMonthsSlide'
import { RecapSummarySlide } from './RecapSummarySlide'
import { RecapTimeSlide } from './RecapTimeSlide'
import { RecapVisitsSlide } from './RecapVisitsSlide'
import { RecapWeeksSlide } from './RecapWeeksSlide'

export function YearRecapSlideContent({
  slide,
  recap,
  year,
  unit,
}: {
  slide: YearRecapSlide
  recap: YearRecap
  year: number
  unit: WeightUnit
}) {
  switch (slide) {
    case 'intro':
      return <RecapIntroSlide year={year} />
    case 'visits':
      return <RecapVisitsSlide recap={recap} year={year} />
    case 'months':
      return (
        recap.busiestMonth !== null && (
          <RecapMonthsSlide
            visitsByMonth={recap.visitsByMonth}
            busiestMonth={recap.busiestMonth}
          />
        )
      )
    case 'weeks':
      return <RecapWeeksSlide recap={recap} />
    case 'time':
      return <RecapTimeSlide recap={recap} />
    case 'milestones':
      return <RecapMilestonesSlide recap={recap} />
    case 'lifts':
      return <RecapLiftsSlide recap={recap} unit={unit} />
    case 'goals':
      return <RecapGoalsSlide recap={recap} unit={unit} />
    case 'summary':
      return <RecapSummarySlide recap={recap} year={year} />
  }
}
