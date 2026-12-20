import { useCountUp } from '#/hooks/useCountUp'
import { formatGoalTarget } from '#/lib/goals'
import type { YearRecap } from '#/lib/recap'
import type { WeightUnit } from '#/types/api'
import { RecapSlide } from './RecapSlide'
import { bigNumberClass, slideHeadingClass } from './year-recap-styles'

const goalsShown = 4

export function RecapGoalsSlide({
  recap: { goalsCompleted },
  unit,
}: {
  recap: YearRecap
  unit: WeightUnit
}) {
  const count = useCountUp(goalsCompleted.length)
  const hidden = goalsCompleted.length - goalsShown

  return (
    <RecapSlide tone="plain">
      <p className={slideHeadingClass}>You hit</p>
      <p className={bigNumberClass}>{Math.round(count)}</p>
      <p className="text-xl">
        {goalsCompleted.length === 1 ? 'goal' : 'goals'}.
      </p>
      <ul className="flex flex-col gap-2">
        {goalsCompleted.slice(0, goalsShown).map((goal) => (
          <li
            key={goal.id}
            className="flex items-baseline justify-between gap-3 rounded-base border-2 border-border bg-secondary-background p-3 shadow-shadow"
          >
            <span className="min-w-0 truncate font-heading">
              {goal.exerciseName}
            </span>
            <span className="text-sm whitespace-nowrap tabular-nums">
              {formatGoalTarget(goal, unit)}
            </span>
          </li>
        ))}
      </ul>
      {hidden > 0 && <p className="tabular-nums">And {hidden} more.</p>}
    </RecapSlide>
  )
}
