import { createFileRoute } from '@tanstack/react-router'
import { SessionDetail } from '#/components/sessions/SessionDetail'
import { PageLoadError } from '#/components/shared/PageLoadError'
import { programsQuery } from '#/lib/queries'

export const Route = createFileRoute('/_app/sessions/$sessionId')({
  loader: ({ context: { queryClient } }) =>
    queryClient.query({ ...programsQuery, staleTime: 'static' }),
  pendingComponent: () => <p>Loading…</p>,
  errorComponent: PageLoadError,
  component: SessionPage,
})

function SessionPage() {
  const { sessionId } = Route.useParams()
  return <SessionDetail sessionId={sessionId} />
}
