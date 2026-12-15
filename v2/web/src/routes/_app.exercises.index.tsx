import { createFileRoute } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { ExerciseList } from '#/components/exercises/ExerciseList'
import { ExerciseCreateForm } from '#/components/exercises/ExerciseCreateForm'
import { FormSheet } from '#/components/shared/FormSheet'
import { PageHeader } from '#/components/shared/PageHeader'
import { PageLoadError } from '#/components/shared/PageLoadError'
import { Button } from '#/components/ui/button'
import { exercisesQuery, goalsQuery, milestonesQuery } from '#/lib/queries'

export const Route = createFileRoute('/_app/exercises/')({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.query({ ...exercisesQuery, staleTime: 'static' }),
      queryClient.query({ ...milestonesQuery, staleTime: 'static' }),
      queryClient.query({ ...goalsQuery, staleTime: 'static' }),
    ]),
  pendingComponent: () => <p>Loading…</p>,
  errorComponent: PageLoadError,
  component: Exercises,
})

function Exercises() {
  return (
    <>
      <PageHeader
        title="Exercises"
        action={
          <FormSheet
            title="New exercise"
            trigger={
              <Button>
                <Plus />
                New exercise
              </Button>
            }
          >
            {(close) => <ExerciseCreateForm onDone={close} />}
          </FormSheet>
        }
      />
      <ExerciseList />
    </>
  )
}
