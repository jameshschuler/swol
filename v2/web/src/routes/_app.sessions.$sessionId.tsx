import { createFileRoute } from '@tanstack/react-router'
import { SessionDetail } from '#/components/sessions/SessionDetail'
import { PageLoadError } from '#/components/shared/PageLoadError'
import { exercisesQuery, programsQuery } from '#/lib/queries'

export const Route = createFileRoute('/_app/sessions/$sessionId')({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.query({ ...programsQuery, staleTime: 'static' }),
      queryClient.query({ ...exercisesQuery, staleTime: 'static' }),
    ]),
  pendingComponent: () => <p>Loading…</p>,
  errorComponent: PageLoadError,
  component: SessionPage,
})

function SessionPage() {
  const { sessionId } = Route.useParams()
  return <SessionDetail sessionId={sessionId} />
}
