import { useState } from 'react'
import { parseProgramDay } from '#/lib/program-days'
import type { ProgramDay } from '#/lib/program-days'
import type { Program } from '#/types/api'

export interface ProgramDayDraft {
  program: Program | undefined
  week: string
  day: string
  setProgramId: (programId: string | null) => void
  setWeek: (week: string) => void
  setDay: (day: string) => void
  value: ProgramDay | null | 'invalid'
}

export function useProgramDayDraft(
  initial: ProgramDay | null,
  programs: Program[],
): ProgramDayDraft {
  const [programId, setProgramId] = useState(initial?.programId ?? null)
  const [week, setWeek] = useState(initial ? String(initial.week) : '')
  const [day, setDay] = useState(initial ? String(initial.day) : '')
  const initialKey = JSON.stringify(initial)
  const [syncedKey, setSyncedKey] = useState(initialKey)
  if (syncedKey !== initialKey) {
    setSyncedKey(initialKey)
    setProgramId(initial?.programId ?? null)
    setWeek(initial ? String(initial.week) : '')
    setDay(initial ? String(initial.day) : '')
  }
  const program = programs.find(({ id }) => id === programId)
  return {
    program,
    week,
    day,
    setProgramId,
    setWeek,
    setDay,
    value: parseProgramDay(program, week, day),
  }
}
