import { CountField } from '#/components/shared/CountField'
import type { ProgramDayDraft } from '#/hooks/useProgramDayDraft'
import { workoutFor } from '#/lib/program-plan'
import { ProgramField } from './ProgramField'

export function ProgramDayFields({
  id,
  draft,
}: {
  id: string
  draft: ProgramDayDraft
}) {
  const { program, value } = draft
  const workout =
    program && value && value !== 'invalid'
      ? workoutFor(program.plan, value.week, value.day)
      : undefined
  const fields = program
    ? [
        {
          key: 'week',
          label: 'Week',
          max: program.weeks,
          value: draft.week,
          onChange: draft.setWeek,
        },
        {
          key: 'day',
          label: 'Day',
          max: program.daysPerWeek,
          value: draft.day,
          onChange: draft.setDay,
        },
      ]
    : []

  return (
    <div className="flex flex-col gap-2 text-left">
      <ProgramField
        id={`${id}-program`}
        value={program?.id ?? null}
        onChange={draft.setProgramId}
      />
      {fields.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {fields.map((field) => (
            <CountField
              key={field.key}
              id={`${id}-${field.key}`}
              label={field.label}
              max={field.max}
              value={field.value}
              onChange={field.onChange}
            />
          ))}
        </div>
      )}
      {workout && <p className="truncate text-sm">Workout: {workout.name}</p>}
      {program && value === 'invalid' && (
        <p className="text-sm text-danger">
          {program.name} runs {program.weeks} weeks of {program.daysPerWeek}{' '}
          days.
        </p>
      )}
    </div>
  )
}
