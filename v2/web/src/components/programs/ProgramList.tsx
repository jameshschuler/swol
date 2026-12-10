import { useSuspenseQuery } from '@tanstack/react-query'
import { taggedVisitCount } from '#/lib/program-days'
import { programsQuery, sessionsQuery } from '#/lib/queries'
import { ProgramRow } from './ProgramRow'

export function ProgramList() {
  const { data: programs } = useSuspenseQuery(programsQuery)
  const { data: sessions } = useSuspenseQuery(sessionsQuery)

  if (programs.length === 0) {
    return (
      <p>
        No programs yet. Describe one and Claude writes it, then tag each visit
        with its week and day.
      </p>
    )
  }
  return (
    <ul className="flex flex-col gap-2">
      {programs.map((program) => (
        <ProgramRow
          key={program.id}
          program={program}
          visits={taggedVisitCount(sessions, program.id)}
        />
      ))}
    </ul>
  )
}
