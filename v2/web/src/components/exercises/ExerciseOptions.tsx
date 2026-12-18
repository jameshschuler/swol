import { SelectItem } from '#/components/ui/select'
import type { Exercise } from '#/types/api'

export function ExerciseOptions({ exercises }: { exercises: Exercise[] }) {
  return exercises.map((exercise) => (
    <SelectItem key={exercise.id} value={exercise.id}>
      {exercise.name}
    </SelectItem>
  ))
}
