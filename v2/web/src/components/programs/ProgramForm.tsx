import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { CountField } from '#/components/shared/CountField'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { useSaveProgram } from '#/hooks/useProgramMutations'
import {
  isCountInRange,
  maxProgramDays,
  maxProgramWeeks,
} from '#/lib/program-days'
import { normalizePlan } from '#/lib/program-plan'
import type { Program } from '#/types/api'

export function ProgramForm({
  program,
  onDone,
}: {
  program?: Program
  onDone: () => void
}) {
  const [name, setName] = useState(program?.name ?? '')
  const [weeks, setWeeks] = useState(String(program?.weeks ?? 6))
  const [daysPerWeek, setDaysPerWeek] = useState(
    String(program?.daysPerWeek ?? 3),
  )
  const saveProgram = useSaveProgram(program?.id)
  const navigate = useNavigate()
  const id = program?.id ?? 'new'
  const isValid =
    name.trim() !== '' &&
    isCountInRange(weeks, maxProgramWeeks) &&
    isCountInRange(daysPerWeek, maxProgramDays)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    saveProgram.mutate(
      {
        name: name.trim(),
        weeks: Number(weeks),
        daysPerWeek: Number(daysPerWeek),
        plan: normalizePlan(
          program?.plan ?? {},
          Number(weeks),
          Number(daysPerWeek),
        ),
      },
      {
        onSuccess: (saved) =>
          program
            ? onDone()
            : navigate({
                to: '/programs/$programId',
                params: { programId: saved.id },
              }),
      },
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`program-${id}-name`}>Name</Label>
        <Input
          id={`program-${id}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="6-week powerbuilding"
          maxLength={100}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <CountField
          id={`program-${id}-weeks`}
          label="Weeks"
          max={maxProgramWeeks}
          value={weeks}
          onChange={setWeeks}
        />
        <CountField
          id={`program-${id}-days`}
          label="Days per week"
          max={maxProgramDays}
          value={daysPerWeek}
          onChange={setDaysPerWeek}
        />
      </div>
      <div className="flex gap-3">
        <Button type="submit" disabled={!isValid || saveProgram.isPending}>
          {program ? 'Save' : 'Create program'}
        </Button>
        <Button type="button" variant="neutral" onClick={onDone}>
          Cancel
        </Button>
      </div>
      {saveProgram.error && (
        <p className="text-danger">{saveProgram.error.message}</p>
      )}
    </form>
  )
}
