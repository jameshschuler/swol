import { useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { AuthCard } from '#/components/auth/AuthCard'
import { CodeStep } from '#/components/auth/CodeStep'
import { EmailStep } from '#/components/auth/EmailStep'
import { redirectIfSignedIn } from '#/lib/supabase'

export const Route = createFileRoute('/login')({
  ssr: false,
  beforeLoad: redirectIfSignedIn,
  component: Login,
})

function Login() {
  const [email, setEmail] = useState('')
  const [codeSent, setCodeSent] = useState(false)

  function handleSent(address: string) {
    setEmail(address)
    setCodeSent(true)
  }

  return (
    <AuthCard
      subtitle={codeSent ? 'Check your email' : 'Sign in or create an account'}
    >
      {codeSent ? (
        <CodeStep email={email} onBack={() => setCodeSent(false)} />
      ) : (
        <EmailStep initialEmail={email} onSent={handleSent} />
      )}
    </AuthCard>
  )
}
