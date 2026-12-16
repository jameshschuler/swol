import { useSuspenseQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { closestGoals } from '#/lib/goals'
import { goalsQuery, meQuery, milestonesQuery } from '#/lib/queries'
import { DashboardCardLink } from './DashboardCardLink'
import { DashboardGoalRow } from './DashboardGoalRow'

export function DashboardGoals() {
  const { data: goals } = useSuspenseQuery(goalsQuery)
  const { data: milestones } = useSuspenseQuery(milestonesQuery)
  const { data: me } = useSuspenseQuery(meQuery)
  const unit = me.weightUnit
  const closest = closestGoals(goals, milestones, 3)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Closest goals</CardTitle>
        <DashboardCardLink to="/goals" label="All goals" />
      </CardHeader>
      <CardContent>
        {closest.length === 0 ? (
          <p>No open goals. Set one on the goals page.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {closest.map(({ goal, progress }) => (
              <DashboardGoalRow
                key={goal.id}
                goal={goal}
                progress={progress}
                unit={unit}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
