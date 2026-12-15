import { createFileRoute } from '@tanstack/react-router'
import { ProgramBuilderPage } from '#/components/programs/ProgramBuilderPage'
import { PageLoadError } from '#/components/shared/PageLoadError'
import { exercisesQuery, meQuery, programsQuery } from '#/lib/queries'

export const Route = createFileRoute('/_app/programs/$programId')({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.query({ ...meQuery, staleTime: 'static' }),
      queryClient.query({ ...programsQuery, staleTime: 'static' }),
      queryClient.query({ ...exercisesQuery, staleTime: 'static' }),
    ]),
  pendingComponent: () => <p>Loading…</p>,
  errorComponent: PageLoadError,
  component: ProgramPage,
})

function ProgramPage() {
  const { programId } = Route.useParams()
  return <ProgramBuilderPage programId={programId} />
}
