import { Link } from '@tanstack/react-router'
import { Pencil, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '#/components/shared/ConfirmDialog'
import { FormSheet } from '#/components/shared/FormSheet'
import { Button } from '#/components/ui/button'
import { useDeleteProgram } from '#/hooks/useProgramMutations'
import { formatCount } from '#/lib/format'
import type { Program } from '#/types/api'
import { ProgramForm } from './ProgramForm'

export function ProgramRow({
  program,
  visits,
}: {
  program: Program
  visits: number
}) {
  const deleteProgram = useDeleteProgram(program.id)

  return (
    <li className="flex items-start gap-3 rounded-base border-2 border-border bg-secondary-background p-3">
      <div className="min-w-0 flex-1">
        <Link
          to="/programs/$programId"
          params={{ programId: program.id }}
          className="block truncate rounded-base font-heading underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          {program.name}
        </Link>
        <p className="text-sm tabular-nums">
          {formatCount(program.weeks, 'week')} · {program.daysPerWeek} days a
          week · {visits} {visits === 1 ? 'visit' : 'visits'} tagged
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <FormSheet
          title="Edit program"
          trigger={
            <Button
              variant="neutral"
              size="icon-sm"
              aria-label={`Edit ${program.name}`}
              title="Edit name, weeks and days"
            >
              <Pencil />
            </Button>
          }
        >
          {(close) => <ProgramForm program={program} onDone={close} />}
        </FormSheet>
        <ConfirmDialog
          title={`Delete ${program.name}?`}
          description="The program is removed for good. Tagged visits keep their week and day."
          confirmLabel="Delete"
          onConfirm={() => deleteProgram.mutate()}
          trigger={
            <Button
              variant="neutral"
              size="icon-sm"
              aria-label={`Delete ${program.name}`}
              title="Delete program"
              disabled={deleteProgram.isPending}
            >
              <Trash2 />
            </Button>
          }
        />
      </div>
    </li>
  )
}
