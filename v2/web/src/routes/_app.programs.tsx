import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { ProgramForm } from '#/components/programs/ProgramForm'
import { ProgramList } from '#/components/programs/ProgramList'
import { FormSheet } from '#/components/shared/FormSheet'
import { PageHeader } from '#/components/shared/PageHeader'
import { PageLoadError } from '#/components/shared/PageLoadError'
import { Button } from '#/components/ui/button'
import { programsQuery, sessionsQuery } from '#/lib/queries'

export const Route = createFileRoute('/_app/programs')({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.query({ ...programsQuery, staleTime: 'static' }),
      queryClient.query({ ...sessionsQuery, staleTime: 'static' }),
    ]),
  pendingComponent: () => <p>Loading…</p>,
  errorComponent: PageLoadError,
  component: Programs,
})

function Programs() {
  return (
    <>
      <PageHeader
        title="Programs"
        description="Tag each visit with its program week and day."
        action={
          <FormSheet
            title="New program"
            trigger={
              <Button>
                <Plus />
                New program
              </Button>
            }
          >
            {(close) => <ProgramForm onDone={close} />}
          </FormSheet>
        }
      />
      <ProgramList />
    </>
  )
}
