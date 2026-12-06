import { useSuspenseQuery } from '@tanstack/react-query'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { programsQuery } from '#/lib/queries'

export function ProgramField({
  id,
  value,
  onChange,
}: {
  id: string
  value: string | null
  onChange: (programId: string | null) => void
}) {
  const { data: programs } = useSuspenseQuery(programsQuery)
  const items = [
    { value: null, label: 'No program' },
    ...programs.map((program) => ({ value: program.id, label: program.name })),
  ]

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>Program</Label>
      <Select value={value} onValueChange={onChange} items={items}>
        <SelectTrigger
          id={id}
          className="bg-secondary-background text-foreground"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value ?? 'none'} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
