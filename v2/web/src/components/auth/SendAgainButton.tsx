import { useEffect, useState } from 'react'
import { Button } from '#/components/ui/button'
import { resendCodeDelayMs } from '#/lib/auth'

export function SendAgainButton({
  disabled,
  onClick,
}: {
  disabled: boolean
  onClick: () => void
}) {
  const [canSend, setCanSend] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setCanSend(true), resendCodeDelayMs)
    return () => clearTimeout(timer)
  }, [])

  return (
    <Button
      type="button"
      variant="neutral"
      size="sm"
      disabled={disabled || !canSend}
      onClick={onClick}
    >
      Send again
    </Button>
  )
}
