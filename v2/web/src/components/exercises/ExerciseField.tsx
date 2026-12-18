import { useQuery } from '@tanstack/react-query'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { pickableExercises, pickerGroups } from '#/lib/exercises'
import { exercisesQuery, milestonesQuery } from '#/lib/queries'
import { ExerciseOptions } from './ExerciseOptions'
import { mostUsedLimit, newExerciseId } from './exercise-constants'
import { NewExerciseForm } from './NewExerciseForm'

export function ExerciseField({
  id,
  value,
  onChange,
}: {
  id: string
  value: string
  onChange: (exerciseId: string) => void
}) {
  const { data = [] } = useQuery(exercisesQuery)
  const { data: milestones = [] } = useQuery(milestonesQuery)
  const exercises = pickableExercises(data, value)
  const { mostUsed, rest } = pickerGroups(exercises, milestones, mostUsedLimit)
  const labels: Record<string, string> = {
    ...Object.fromEntries(
      exercises.map((exercise) => [exercise.id, exercise.name]),
    ),
    [newExerciseId]: '+ New exercise',
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Exercise</Label>
      <Select
        value={value || null}
        onValueChange={(next) => onChange(next ?? '')}
        items={labels}
      >
        <SelectTrigger
          id={id}
          className="bg-secondary-background text-foreground"
        >
          <SelectValue placeholder="Choose an exercise" />
        </SelectTrigger>
        <SelectContent>
          {mostUsed.length > 0 && (
            <SelectGroup>
              <SelectLabel className="font-heading text-xs">
                Most used
              </SelectLabel>
              <ExerciseOptions exercises={mostUsed} />
            </SelectGroup>
          )}
          {rest.length > 0 && (
            <SelectGroup>
              {mostUsed.length > 0 && (
                <SelectLabel className="font-heading text-xs">
                  Other exercises
                </SelectLabel>
              )}
              <ExerciseOptions exercises={rest} />
            </SelectGroup>
          )}
          <SelectItem value={newExerciseId}>+ New exercise</SelectItem>
        </SelectContent>
      </Select>
      {value === newExerciseId && <NewExerciseForm onCreated={onChange} />}
    </div>
  )
}
