import { useSuspenseQuery } from '@tanstack/react-query'
import { BackLink } from '#/components/shared/BackLink'
import { PageHeader } from '#/components/shared/PageHeader'
import { ProgramBuilderProvider } from '#/contexts/program-builder-context'
import { programsQuery } from '#/lib/queries'
import { ProgramBuilder } from './ProgramBuilder'

export function ProgramBuilderPage({ programId }: { programId: string }) {
  const { data: programs } = useSuspenseQuery(programsQuery)
  const program = programs.find(({ id }) => id === programId)

  return (
    <>
      <BackLink to="/programs" label="All programs" />
      {program ? (
        <ProgramBuilderProvider key={program.id} program={program}>
          <ProgramBuilder />
        </ProgramBuilderProvider>
      ) : (
        <PageHeader
          title="Program not found"
          description="It may have been deleted."
        />
      )}
    </>
  )
}
