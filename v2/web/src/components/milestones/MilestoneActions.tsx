import { useRef, useState } from 'react'
import { Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { ConfirmDialog } from '#/components/shared/ConfirmDialog'
import { FormSheet } from '#/components/shared/FormSheet'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { useDeleteMilestone } from '#/hooks/useMilestoneMutations'
import type { Milestone } from '#/types/api'
import { MilestoneEditForm } from './MilestoneEditForm'

export function MilestoneActions({ milestone }: { milestone: Milestone }) {
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const deleteMilestone = useDeleteMilestone()
  const menuTrigger = useRef<HTMLButtonElement>(null)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              ref={menuTrigger}
              variant="neutral"
              size="icon-sm"
              aria-label="Milestone actions"
              title="Milestone actions"
              disabled={deleteMilestone.isPending}
            />
          }
        >
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-36">
          <DropdownMenuItem className="py-2" onClick={() => setEditing(true)}>
            <Pencil />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem
            className="py-2 text-danger"
            onClick={() => setDeleting(true)}
          >
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <FormSheet
        title="Edit milestone"
        open={editing}
        onOpenChange={setEditing}
        finalFocus={menuTrigger}
      >
        {(close) => <MilestoneEditForm milestone={milestone} onDone={close} />}
      </FormSheet>
      <ConfirmDialog
        title="Delete this milestone?"
        description="It's removed from your records for good."
        confirmLabel="Delete"
        open={deleting}
        onOpenChange={setDeleting}
        finalFocus={menuTrigger}
        onConfirm={() => deleteMilestone.mutate(milestone.id)}
      />
    </>
  )
}
