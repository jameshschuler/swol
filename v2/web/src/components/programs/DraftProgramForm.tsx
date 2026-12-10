import { useState } from 'react'
import type { FormEvent } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import { useWriteProgram } from '#/hooks/useProgramMutations'

export function DraftProgramForm({ onDone }: { onDone: () => void }) {
  const [instruction, setInstruction] = useState('')
  const writeProgram = useWriteProgram()

  const submit = (event: FormEvent) => {
    event.preventDefault()
    writeProgram.mutate(instruction.trim())
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <Label htmlFor="program-instruction">Describe the program</Label>
      <Textarea
        id="program-instruction"
        value={instruction}
        onChange={(event) => setInstruction(event.target.value)}
        placeholder="6-week powerbuilding, 3 days a week. Alternate A and B weeks: heavy bench and squat days, back-offs at 75%, deload in week 6."
        rows={5}
        maxLength={2000}
        disabled={writeProgram.isPending}
      />
      <p className="text-sm">
        Claude writes it from your exercise list. It can take a minute, and the
        program opens when it's ready.
      </p>
      <div className="flex gap-3">
        <Button
          type="submit"
          disabled={instruction.trim() === '' || writeProgram.isPending}
        >
          <Sparkles />
          {writeProgram.isPending ? 'Claude is writing…' : 'Write program'}
        </Button>
        <Button
          type="button"
          variant="neutral"
          disabled={writeProgram.isPending}
          onClick={onDone}
        >
          Cancel
        </Button>
      </div>
      {writeProgram.error && (
        <p className="text-danger">{writeProgram.error.message}</p>
      )}
    </form>
  )
}
