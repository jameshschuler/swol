import type { YearRecap, YearRecapSlide } from '#/lib/recap'
import type { WeightUnit } from '#/types/api'
import { RecapAchievementsSlide } from './RecapAchievementsSlide'
import { RecapClockSlide } from './RecapClockSlide'
import { RecapGainSlide } from './RecapGainSlide'
import { RecapGoalsSlide } from './RecapGoalsSlide'
import { RecapIntroSlide } from './RecapIntroSlide'
import { RecapLiftsSlide } from './RecapLiftsSlide'
import { RecapMilestonesSlide } from './RecapMilestonesSlide'
import { RecapMonthsSlide } from './RecapMonthsSlide'
import { RecapSummarySlide } from './RecapSummarySlide'
import { RecapTimeSlide } from './RecapTimeSlide'
import { RecapVisitsSlide } from './RecapVisitsSlide'
import { RecapWeekdaySlide } from './RecapWeekdaySlide'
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
  switch (slide.kind) {
    case 'intro':
      return <RecapIntroSlide year={year} />
    case 'visits':
      return <RecapVisitsSlide recap={recap} year={year} />
    case 'months':
      return (
        <RecapMonthsSlide
          visitsByMonth={recap.visitsByMonth}
          busiestMonth={slide.busiestMonth}
        />
      )
    case 'weeks':
      return <RecapWeeksSlide recap={recap} />
    case 'weekday':
      return (
        <RecapWeekdaySlide
          visitsByWeekday={recap.visitsByWeekday}
          favoriteWeekday={slide.favoriteWeekday}
        />
      )
    case 'time':
      return <RecapTimeSlide recap={recap} />
    case 'clock':
      return <RecapClockSlide trainingTime={slide.trainingTime} />
    case 'milestones':
      return <RecapMilestonesSlide recap={recap} />
    case 'gain':
      return <RecapGainSlide gain={slide.gain} unit={unit} />
    case 'lifts':
      return <RecapLiftsSlide recap={recap} unit={unit} />
    case 'goals':
      return <RecapGoalsSlide recap={recap} unit={unit} />
    case 'achievements':
      return <RecapAchievementsSlide recap={recap} />
    case 'summary':
      return <RecapSummarySlide recap={recap} year={year} />
  }
}
