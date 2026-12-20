import { createFileRoute } from '@tanstack/react-router'
import { PageLoadError } from '#/components/shared/PageLoadError'
import { YearRecapView } from '#/components/year-recap/YearRecapView'
import {
  goalsQuery,
  legacyCheckInsQuery,
  meQuery,
  milestonesQuery,
  sessionsQuery,
} from '#/lib/queries'

export const Route = createFileRoute('/_app/recap_/$year')({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.query({ ...meQuery, staleTime: 'static' }),
      queryClient.query({ ...sessionsQuery, staleTime: 'static' }),
      queryClient.query({ ...legacyCheckInsQuery, staleTime: 'static' }),
      queryClient.query({ ...milestonesQuery, staleTime: 'static' }),
      queryClient.query({ ...goalsQuery, staleTime: 'static' }),
    ]),
  pendingComponent: () => <p>Loading…</p>,
  errorComponent: PageLoadError,
  component: YearRecapView,
})
