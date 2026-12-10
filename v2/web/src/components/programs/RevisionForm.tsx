import { useState } from 'react'
import type { FormEvent } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import { useProgramBuilderContext } from '#/contexts/program-builder-context'

export function RevisionForm() {
  const { revise, isRevising, reviseError, isSaving } =
    useProgramBuilderContext()
  const [instruction, setInstruction] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    revise(instruction.trim(), () => setInstruction(''))
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <Label htmlFor="program-revision">Ask Claude for a change</Label>
      <Textarea
        id="program-revision"
        value={instruction}
        onChange={(event) => setInstruction(event.target.value)}
        placeholder="Make week 6 a deload. Swap leg press for hack squat."
        rows={3}
        maxLength={2000}
        disabled={isRevising}
      />
      <Button
        type="submit"
        className="self-start"
        disabled={instruction.trim() === '' || isRevising || isSaving}
      >
        <Sparkles />
        {isRevising ? 'Claude is revising…' : 'Revise'}
      </Button>
      {reviseError && <p className="text-danger">{reviseError.message}</p>}
    </form>
  )
}
