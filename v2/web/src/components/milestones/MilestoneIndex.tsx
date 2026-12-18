import { useState } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { Input } from '#/components/ui/input'
import {
  byLatestMilestone,
  groupByExercise,
  searchExercises,
} from '#/lib/milestones'
import { meQuery, milestonesQuery } from '#/lib/queries'
import { MilestoneIndexRow } from './MilestoneIndexRow'

const route = getRouteApi('/_app/milestones')

export function MilestoneIndex() {
  const { data: milestones } = useSuspenseQuery(milestonesQuery)
  const { data: me } = useSuspenseQuery(meQuery)
  const { q = '' } = route.useSearch()
  const navigate = route.useNavigate()
  const [query, setQuery] = useState(q)

  if (milestones.length === 0) {
    return <p>No milestones yet. Log your first one above.</p>
  }

  const variations = byLatestMilestone(
    searchExercises(groupByExercise(milestones), query),
  )

  return (
    <section className="flex flex-col gap-3">
      <Input
        type="search"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          navigate({ search: { q: event.target.value }, replace: true })
        }}
        placeholder="Search exercises"
        aria-label="Search exercises"
      />
      {variations.length === 0 ? (
        <p>No exercises match “{query.trim()}”.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {variations.map((variation) => (
            <MilestoneIndexRow
              key={variation.exerciseId}
              variation={variation}
              unit={me.weightUnit}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
