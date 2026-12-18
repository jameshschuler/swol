import { createFileRoute } from '@tanstack/react-router'
import { LogMilestoneButton } from '#/components/milestones/LogMilestoneButton'
import { MilestoneIndex } from '#/components/milestones/MilestoneIndex'
import { PageHeader } from '#/components/shared/PageHeader'
import { PageLoadError } from '#/components/shared/PageLoadError'
import { TotalsSection } from '#/components/totals/TotalsSection'
import { meQuery, milestonesQuery } from '#/lib/queries'

export const Route = createFileRoute('/_app/milestones')({
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({
    q:
      typeof search.q === 'string' && search.q.trim() !== ''
        ? search.q
        : undefined,
  }),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.query({ ...meQuery, staleTime: 'static' }),
      queryClient.query({ ...milestonesQuery, staleTime: 'static' }),
    ]),
  pendingComponent: () => <p>Loading…</p>,
  errorComponent: PageLoadError,
  component: Milestones,
})

function Milestones() {
  return (
    <>
      <PageHeader
        title="Milestones"
        description="Your personal records."
        action={<LogMilestoneButton />}
      />
      <div className="flex flex-col gap-6">
        <TotalsSection />
        <MilestoneIndex />
      </div>
    </>
  )
}
