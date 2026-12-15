import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { useCreateExercise } from '#/hooks/useExerciseMutations'
import { BaseExerciseField } from './BaseExerciseField'

export function ExerciseCreateForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('')
  const [baseExerciseId, setBaseExerciseId] = useState<string | null>(null)
  const nameId = useId()
  const baseFieldId = useId()
  const createExercise = useCreateExercise()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    createExercise.mutate(
      { name: name.trim(), baseExerciseId },
      { onSuccess: onDone },
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <Label htmlFor={nameId}>Name</Label>
        <Input
          id={nameId}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Paused Bench Press"
          maxLength={100}
        />
      </div>
      <BaseExerciseField
        id={baseFieldId}
        value={baseExerciseId}
        onChange={setBaseExerciseId}
      />
      <div className="flex gap-3">
        <Button
          type="submit"
          disabled={name.trim() === '' || createExercise.isPending}
        >
          Add exercise
        </Button>
        <Button type="button" variant="neutral" onClick={onDone}>
          Cancel
        </Button>
      </div>
      {createExercise.error && (
        <p className="text-danger">{createExercise.error.message}</p>
      )}
    </form>
  )
}
