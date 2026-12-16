import { createClient } from '@supabase/supabase-js'
import { redirect } from '@tanstack/react-router'
import { loginErrorMessage } from './auth'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)

export async function getSession() {
  const { data } = await supabase.auth.getSession()
  return data.session
}

export async function redirectIfSignedIn() {
  if (await getSession()) {
    throw redirect({ to: '/dashboard' })
  }
}

export async function sendLoginCode(email: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithOtp({ email })
  return error ? loginErrorMessage(error.code, error.message) : null
}

export async function verifyLoginCode(
  email: string,
  code: string,
): Promise<string | null> {
  const { error } = await supabase.auth.verifyOtp({
    email,
    token: code,
    type: 'email',
  })
  return error ? loginErrorMessage(error.code, error.message) : null
}

export async function signOut(): Promise<string | null> {
  const { error } = await supabase.auth.signOut()
  return error ? error.message : null
}
