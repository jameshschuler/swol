import { useSuspenseQuery } from '@tanstack/react-query'
import { PageHeader } from '#/components/shared/PageHeader'
import { useProgramBuilderContext } from '#/contexts/program-builder-context'
import { formatCount } from '#/lib/format'
import { meQuery } from '#/lib/queries'
import { PendingRevision } from './PendingRevision'
import { ProgramProgression } from './ProgramProgression'
import { ProgramSchedule } from './ProgramSchedule'
import { ProgramWorkouts } from './ProgramWorkouts'
import { RevisionForm } from './RevisionForm'

export function ProgramBuilder() {
  const { shown } = useProgramBuilderContext()
  const { data: me } = useSuspenseQuery(meQuery)

  return (
    <>
      <PageHeader
        title={shown.name}
        description={`${formatCount(shown.weeks, 'week')} · ${shown.daysPerWeek} days a week`}
      />
      <div className="flex flex-col gap-6">
        <PendingRevision />
        {me.features.programDrafting && <RevisionForm />}
        {shown.plan.notes && (
          <p className="whitespace-pre-line">{shown.plan.notes}</p>
        )}
        <ProgramWorkouts />
        <ProgramProgression />
        <ProgramSchedule />
      </div>
    </>
  )
}
