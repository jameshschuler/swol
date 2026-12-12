import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from '#/components/ui/toast'
import { api } from '#/lib/api'
import { programsQuery, sessionsQuery } from '#/lib/queries'
import type { Program } from '#/types/api'

export type ProgramInput = Pick<Program, 'name' | 'weeks' | 'daysPerWeek'>

function useInvalidatePrograms() {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: programsQuery.queryKey })
}

export function useSaveProgram(programId?: string) {
  const invalidate = useInvalidatePrograms()
  return useMutation({
    mutationFn: (program: ProgramInput) =>
      api<Program>(programId ? `/programs/${programId}` : '/programs', {
        method: programId ? 'PATCH' : 'POST',
        body: JSON.stringify(program),
      }),
    onSuccess: () => {
      toast.add({
        title: programId ? 'Program updated' : 'Program created',
        type: 'success',
      })
      return invalidate()
    },
  })
}

export function useDeleteProgram(programId: string) {
  const queryClient = useQueryClient()
  const invalidate = useInvalidatePrograms()
  return useMutation({
    mutationFn: () => api<void>(`/programs/${programId}`, { method: 'DELETE' }),
    onSuccess: () =>
      Promise.all([
        invalidate(),
        queryClient.invalidateQueries({ queryKey: sessionsQuery.queryKey }),
      ]),
    onError: (error) =>
      toast.add({
        title: "Couldn't delete program",
        description: error.message,
      }),
  })
}
