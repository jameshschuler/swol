import { Medal } from 'lucide-react'
import { tierColor } from '#/components/achievements/achievement-styles'
import { useCountUp } from '#/hooks/useCountUp'
import type { YearRecap } from '#/lib/recap'
import { cn } from '#/lib/utils'
import { RecapSlide } from './RecapSlide'
import { bigNumberClass, slideHeadingClass } from './year-recap-styles'

const unlocksShown = 4

export function RecapAchievementsSlide({
  recap: { achievementsUnlocked },
}: {
  recap: YearRecap
}) {
  const count = useCountUp(achievementsUnlocked.length)
  const hidden = achievementsUnlocked.length - unlocksShown

  return (
    <RecapSlide tone="main">
      <p className={slideHeadingClass}>You unlocked</p>
      <p className={bigNumberClass}>{Math.round(count)}</p>
      <p className="text-xl">
        {achievementsUnlocked.length === 1 ? 'achievement' : 'achievements'}.
      </p>
      <ul className="flex flex-col gap-2">
        {achievementsUnlocked
          .slice(0, unlocksShown)
          .map(({ achievement, level }) => (
            <li
              key={achievement.code}
              className="flex items-center gap-3 rounded-base border-2 border-border bg-secondary-background p-3 text-foreground shadow-shadow"
            >
              <span
                className={cn(
                  'flex size-8 shrink-0 items-center justify-center rounded-base border-2 border-border text-black',
                  tierColor(level, achievement.tiers.length),
                )}
              >
                <Medal className="size-4" />
              </span>
              <span className="min-w-0 flex-1 truncate font-heading">
                {achievement.title}
              </span>
              {achievement.tiers.length > 1 && (
                <span className="text-sm whitespace-nowrap tabular-nums">
                  {achievement.tiers[level - 1].label}
                </span>
              )}
            </li>
          ))}
      </ul>
      {hidden > 0 && <p className="tabular-nums">And {hidden} more.</p>}
    </RecapSlide>
  )
}
