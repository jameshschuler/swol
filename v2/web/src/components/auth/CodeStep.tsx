import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { REGEXP_ONLY_DIGITS } from 'input-otp'
import { Button } from '#/components/ui/button'
import { CardContent, CardFooter } from '#/components/ui/card'
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from '#/components/ui/input-otp'
import { Label } from '#/components/ui/label'
import { useAuthAction } from '#/hooks/useAuthAction'
import { emailCodeLength, isEmailCode } from '#/lib/auth'
import { sendLoginCode, verifyLoginCode } from '#/lib/supabase'
import { FormError } from './FormError'
import { SendAgainButton } from './SendAgainButton'

export function CodeStep({
  email,
  onBack,
}: {
  email: string
  onBack: () => void
}) {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [sends, setSends] = useState(0)
  const { error, setError, pending, run } = useAuthAction()

  async function signIn(value: string) {
    const signedIn = await run(() => verifyLoginCode(email, value), {
      keepPendingOnSuccess: true,
    })
    if (signedIn) {
      await navigate({ to: '/dashboard' })
    }
  }

  async function sendAgain() {
    if (await run(() => sendLoginCode(email))) {
      setCode('')
      setSends((count) => count + 1)
    }
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!isEmailCode(code)) {
      setError(`Enter the ${emailCodeLength}-digit code from the email.`)
      return
    }
    signIn(code)
  }

  return (
    <form onSubmit={handleSubmit}>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="code">Code</Label>
          <InputOTP
            id="code"
            maxLength={emailCodeLength}
            pattern={REGEXP_ONLY_DIGITS}
            autoComplete="one-time-code"
            autoFocus
            value={code}
            readOnly={pending}
            onChange={(value) => {
              setCode(value)
              setError(null)
            }}
            onComplete={signIn}
          >
            <InputOTPGroup>
              {Array.from({ length: emailCodeLength }, (_, index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  className="text-base tabular-nums"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
          <p className="text-sm">
            We sent a code to{' '}
            <span className="font-heading break-all">{email}</span>.
          </p>
        </div>
        <FormError message={error} />
      </CardContent>
      <CardFooter className="mt-6 flex flex-col gap-4">
        <Button type="submit" className="w-full" disabled={pending}>
          Sign in
        </Button>
        <div className="flex w-full flex-wrap justify-between gap-2">
          <Button
            type="button"
            variant="neutral"
            size="sm"
            disabled={pending}
            onClick={onBack}
          >
            Use a different email
          </Button>
          <SendAgainButton key={sends} disabled={pending} onClick={sendAgain} />
        </div>
      </CardFooter>
    </form>
  )
}
