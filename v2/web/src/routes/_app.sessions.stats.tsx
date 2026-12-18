import { createFileRoute } from '@tanstack/react-router'
import { BackLink } from '#/components/shared/BackLink'
import { PageHeader } from '#/components/shared/PageHeader'
import { PageLoadError } from '#/components/shared/PageLoadError'
import { StatsView } from '#/components/stats/StatsView'
import { TotalsSection } from '#/components/totals/TotalsSection'
import {
  legacyCheckInsQuery,
  meQuery,
  milestonesQuery,
  sessionsQuery,
} from '#/lib/queries'

export const Route = createFileRoute('/_app/sessions/stats')({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.query({ ...meQuery, staleTime: 'static' }),
      queryClient.query({ ...sessionsQuery, staleTime: 'static' }),
      queryClient.query({ ...legacyCheckInsQuery, staleTime: 'static' }),
      queryClient.query({ ...milestonesQuery, staleTime: 'static' }),
    ]),
  pendingComponent: () => <p>Loading…</p>,
  errorComponent: PageLoadError,
  component: Stats,
})

function Stats() {
  return (
    <>
      <BackLink to="/sessions" label="All sessions" />
      <PageHeader
        title="Stats"
        description="How often you show up, and how strong you've gotten."
      />
      <div className="flex flex-col gap-6">
        <StatsView />
        <TotalsSection />
      </div>
    </>
  )
}
