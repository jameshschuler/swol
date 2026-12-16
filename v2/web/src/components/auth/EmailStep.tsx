import { useState } from 'react'
import { Button } from '#/components/ui/button'
import { CardContent, CardFooter } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { useAuthAction } from '#/hooks/useAuthAction'
import { sendLoginCode } from '#/lib/supabase'
import { FormError } from './FormError'

export function EmailStep({
  initialEmail,
  onSent,
}: {
  initialEmail: string
  onSent: (email: string) => void
}) {
  const [email, setEmail] = useState(initialEmail)
  const { error, pending, run } = useAuthAction()

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const address = email.trim()
    if (await run(() => sendLoginCode(address))) {
      onSent(address)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <p className="text-sm">We'll email you a code. No password needed.</p>
        </div>
        <FormError message={error} />
      </CardContent>
      <CardFooter className="mt-6">
        <Button type="submit" className="w-full" disabled={pending}>
          Send code
        </Button>
      </CardFooter>
    </form>
  )
}
