import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { DraftProgramForm } from '#/components/programs/DraftProgramForm'
import { ProgramForm } from '#/components/programs/ProgramForm'
import { ProgramList } from '#/components/programs/ProgramList'
import { FormSheet } from '#/components/shared/FormSheet'
import { PageHeader } from '#/components/shared/PageHeader'
import { PageLoadError } from '#/components/shared/PageLoadError'
import { Button } from '#/components/ui/button'
import { meQuery, programsQuery, sessionsQuery } from '#/lib/queries'

export const Route = createFileRoute('/_app/programs/')({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.query({ ...meQuery, staleTime: 'static' }),
      queryClient.query({ ...programsQuery, staleTime: 'static' }),
      queryClient.query({ ...sessionsQuery, staleTime: 'static' }),
    ]),
  pendingComponent: () => <p>Loading…</p>,
  errorComponent: PageLoadError,
  component: Programs,
})

function Programs() {
  const { data: me } = useSuspenseQuery(meQuery)
  const drafting = me.features.programDrafting

  return (
    <>
      <PageHeader
        title="Programs"
        description={
          drafting
            ? 'Describe a program and Claude writes it.'
            : 'Tag each visit with its program week and day.'
        }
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
            {(close) =>
              drafting ? (
                <DraftProgramForm onDone={close} />
              ) : (
                <ProgramForm onDone={close} />
              )
            }
          </FormSheet>
        }
      />
      <ProgramList />
    </>
  )
}
