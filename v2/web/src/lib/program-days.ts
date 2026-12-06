import type { Program, WorkoutSession } from '#/types/api'

export const maxProgramWeeks = 52
export const maxProgramDays = 7

export interface ProgramDay {
  programId: string
  week: number
  day: number
}

export type WeekAndDay = Pick<ProgramDay, 'week' | 'day'>

export function programDayTag(session: WorkoutSession): WeekAndDay | null {
  if (session.programWeek === null || session.programDay === null) {
    return null
  }
  return { week: session.programWeek, day: session.programDay }
}

export function programDayOf(session: WorkoutSession): ProgramDay | null {
  const tag = programDayTag(session)
  return tag && session.programId !== null
    ? { programId: session.programId, ...tag }
    : null
}

export function nextProgramDay(
  sessions: WorkoutSession[],
  programs: Program[],
): ProgramDay | null {
  const last = sessions
    .filter((session) =>
      programs.some((program) => program.id === session.programId),
    )
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))
    .map(programDayOf)
    .at(0)
  const program = programs.find(({ id }) => id === last?.programId)
  if (!last || !program) {
    return null
  }
  if (last.day < program.daysPerWeek) {
    return { ...last, day: last.day + 1 }
  }
  return last.week < program.weeks
    ? { ...last, week: last.week + 1, day: 1 }
    : null
}

export function parseProgramDay(
  program: Program | undefined,
  week: string,
  day: string,
): ProgramDay | null | 'invalid' {
  if (!program) {
    return null
  }
  return isCountInRange(week, program.weeks) &&
    isCountInRange(day, program.daysPerWeek)
    ? { programId: program.id, week: Number(week), day: Number(day) }
    : 'invalid'
}

export function isCountInRange(value: string, max: number): boolean {
  const count = Number(value)
  return value !== '' && Number.isInteger(count) && count >= 1 && count <= max
}

export function taggedVisitCount(
  sessions: WorkoutSession[],
  programId: string,
): number {
  return sessions.filter((session) => session.programId === programId).length
}
