import { formatShortDate, formatTime } from '#/lib/format'
import { timeOfDay } from '#/lib/recap'
import type { TimeOfDay, TrainingTime } from '#/lib/recap'
import { RecapSlide } from './RecapSlide'
import { bigNumberClass, slideHeadingClass } from './year-recap-styles'

const timeOfDayHeading: Record<TimeOfDay, string> = {
  morning: 'You’re an early bird',
  midday: 'You train midday',
  evening: 'You’re a night owl',
}

export function RecapClockSlide({
  trainingTime: { usual, earliest },
}: {
  trainingTime: TrainingTime
}) {
  return (
    <RecapSlide tone="main">
      <p className={slideHeadingClass}>
        {timeOfDayHeading[timeOfDay(usual.startedAt)]}
      </p>
      <p className={bigNumberClass}>{formatTime(usual.startedAt)}</p>
      <p className="text-xl">is when you usually start.</p>
      <p className="tabular-nums">
        Earliest: {formatTime(earliest.startedAt)} on{' '}
        {formatShortDate(new Date(earliest.startedAt))}.
      </p>
    </RecapSlide>
  )
}
