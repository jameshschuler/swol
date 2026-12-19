import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { monthKey } from '#/lib/dates'
import type { CalendarMonth } from '#/lib/dates'

export function RecapMonthButton({
  month,
  label,
  disabled,
  children,
}: {
  month: CalendarMonth
  label: string
  disabled: boolean
  children: ReactNode
}) {
  if (disabled) {
    return (
      <Button variant="neutral" size="icon-sm" aria-label={label} disabled>
        {children}
      </Button>
    )
  }
  return (
    <Button
      variant="neutral"
      size="icon-sm"
      aria-label={label}
      nativeButton={false}
      render={<Link to="/recap" search={{ month: monthKey(month) }} />}
    >
      {children}
    </Button>
  )
}
