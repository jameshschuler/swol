import { toast } from '#/components/ui/toast'
import { useAuthAction } from '#/hooks/useAuthAction'
import { signOut } from '#/lib/supabase'

export function useSignOut() {
  const { pending, run } = useAuthAction()

  function signOutOrToast() {
    return run(
      async () => {
        const error = await signOut()
        if (error) {
          toast.add({ title: "Couldn't sign out", description: error })
        }
        return error
      },
      { keepPendingOnSuccess: true },
    )
  }

  return { signOut: signOutOrToast, pending }
}
