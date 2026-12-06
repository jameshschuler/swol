import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'

export function CountField({
  id,
  label,
  max,
  value,
  onChange,
}: {
  id: string
  label: string
  max: number
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min="1"
        max={max}
        step="1"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 min-w-0"
      />
    </div>
  )
}
