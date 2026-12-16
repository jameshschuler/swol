import { useSuspenseQuery } from '@tanstack/react-query'
import { goalLadders } from '#/lib/goals'
import { goalsQuery, meQuery, milestonesQuery } from '#/lib/queries'
import { GoalLadderCard } from './GoalLadderCard'

export function GoalList() {
  const { data: goals } = useSuspenseQuery(goalsQuery)
  const { data: milestones } = useSuspenseQuery(milestonesQuery)
  const { data: me } = useSuspenseQuery(meQuery)
  const unit = me.weightUnit

  if (goals.length === 0) {
    return <p>No goals yet. Set your first one above.</p>
  }

  const sections = [
    { title: 'Open', goals: goals.filter((goal) => !goal.completedAt) },
    {
      title: 'Completed',
      goals: goals.filter((goal) => goal.completedAt),
    },
  ].filter((section) => section.goals.length > 0)

  return sections.map((section) => (
    <section key={section.title} className="flex flex-col gap-3">
      <h2 className="font-heading text-xl">{section.title}</h2>
      {goalLadders(section.goals).map((ladder) => (
        <GoalLadderCard
          key={ladder.exerciseId}
          ladder={ladder}
          milestones={milestones}
          unit={unit}
        />
      ))}
    </section>
  ))
}
