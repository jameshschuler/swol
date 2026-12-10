import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import { useDraftProgram, useSaveProgram } from '#/hooks/useProgramMutations'
import type { ProgramInput } from '#/hooks/useProgramMutations'
import { normalizePlan } from '#/lib/program-plan'
import type { Program, ProgramDraft, ProgramPlan } from '#/types/api'

export interface ProgramBuilderState {
  shown: ProgramInput & { plan: ProgramPlan }
  pendingSummary: string | null
  revise: (instruction: string, onDone: () => void) => void
  isRevising: boolean
  reviseError: Error | null
  save: () => void
  isSaving: boolean
  saveError: Error | null
  discard: () => void
}

const ProgramBuilderContext = createContext<ProgramBuilderState | null>(null)

export function ProgramBuilderProvider({
  program,
  children,
}: {
  program: Program
  children: ReactNode
}) {
  const [pending, setPending] = useState<ProgramDraft | null>(null)
  const draftProgram = useDraftProgram()
  const saveProgram = useSaveProgram(program.id)
  const source = pending ?? program
  const shown = {
    name: source.name,
    weeks: source.weeks,
    daysPerWeek: source.daysPerWeek,
    plan: normalizePlan(source.plan, source.weeks, source.daysPerWeek),
  }

  const revise = (instruction: string, onDone: () => void) =>
    draftProgram.mutate(
      { instruction, current: shown },
      {
        onSuccess: (draft) => {
          setPending(draft)
          onDone()
        },
      },
    )

  const save = () =>
    saveProgram.mutate(shown, { onSuccess: () => setPending(null) })

  return (
    <ProgramBuilderContext.Provider
      value={{
        shown,
        pendingSummary: pending?.summary ?? null,
        revise,
        isRevising: draftProgram.isPending,
        reviseError: draftProgram.error,
        save,
        isSaving: saveProgram.isPending,
        saveError: saveProgram.error,
        discard: () => setPending(null),
      }}
    >
      {children}
    </ProgramBuilderContext.Provider>
  )
}

export function useProgramBuilderContext(): ProgramBuilderState {
  const context = useContext(ProgramBuilderContext)
  if (!context) {
    throw new Error(
      'useProgramBuilderContext must be used inside ProgramBuilderProvider',
    )
  }
  return context
}
