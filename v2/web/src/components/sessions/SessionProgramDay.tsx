import type { FormEvent } from 'react'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Button } from '#/components/ui/button'
import { useProgramDayDraft } from '#/hooks/useProgramDayDraft'
import { useSetSessionProgramDay } from '#/hooks/useSessionMutations'
import { programDayOf } from '#/lib/program-days'
import { programsQuery } from '#/lib/queries'
import type { WorkoutSession } from '#/types/api'
import { ProgramDayFields } from './ProgramDayFields'

export function SessionProgramDay({ session }: { session: WorkoutSession }) {
  const { data: programs } = useSuspenseQuery(programsQuery)
  const saved = programDayOf(session)
  const draft = useProgramDayDraft(saved, programs)
  const setProgramDay = useSetSessionProgramDay(session.id)
  const isDirty =
    draft.value === 'invalid' ||
    draft.value?.programId !== saved?.programId ||
    draft.value?.week !== saved?.week ||
    draft.value?.day !== saved?.day

  if (programs.length === 0 && !saved) {
    return null
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (draft.value === 'invalid') {
      return
    }
    setProgramDay.mutate(draft.value)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <p className="font-heading">Program day</p>
      <div className="max-w-xs">
        <ProgramDayFields id={`program-${session.id}`} draft={draft} />
      </div>
      <Button
        type="submit"
        className="self-start"
        disabled={
          !isDirty || draft.value === 'invalid' || setProgramDay.isPending
        }
      >
        Save program day
      </Button>
      {setProgramDay.error && (
        <p className="text-danger">{setProgramDay.error.message}</p>
      )}
    </form>
  )
}
