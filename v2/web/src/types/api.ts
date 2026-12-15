export type WeightUnit = 'lb' | 'kg'

export interface Me {
  id: string
  email: string
  weightUnit: WeightUnit
  features: { programDrafting: boolean }
}

export type SessionStatus = 'active' | 'paused' | 'completed'

export type SessionKind = 'workout' | 'check_in'

export interface WorkoutSession {
  id: string
  kind: SessionKind
  status: SessionStatus
  startedAt: string
  pausedAt: string | null
  pausedSeconds: number
  endedAt: string | null
  notes: string | null
  programId: string | null
  programWeek: number | null
  programDay: number | null
  createdAt: string
}

export interface PlanExercise {
  exerciseId: string
  prescription: string
  mainLift: boolean
}

export interface PlanWorkout {
  id: string
  name: string
  exercises: PlanExercise[]
}

export interface PlanWeek {
  topSet: string
  backOff: string
  focus: string
}

export interface ProgramPlan {
  notes: string
  progression: PlanWeek[]
  workouts: PlanWorkout[]
  schedule: string[][]
}

export interface Program {
  id: string
  name: string
  weeks: number
  daysPerWeek: number
  plan: Partial<ProgramPlan>
  createdAt: string
}

export interface ProgramDraft {
  name: string
  weeks: number
  daysPerWeek: number
  plan: ProgramPlan
  summary: string
}

export interface LegacyCheckIn {
  id: number
  checkedInAt: string
}

export interface Exercise {
  id: string
  userId: string | null
  name: string
  baseExerciseId: string | null
  hidden: boolean
}

export interface Milestone {
  id: string
  exerciseId: string
  exerciseName: string
  baseExerciseId: string | null
  baseExerciseName: string | null
  weight: number
  unit: WeightUnit
  weightKg: number
  reps: number
  rpe: number | null
  achievedAt: string
  note: string | null
}

export interface NewMilestone {
  exerciseId: string
  weight: number
  unit: WeightUnit
  reps: number
  rpe: number | null
  achievedAt: string
  note: string
}

export interface Goal {
  id: string
  exerciseId: string
  exerciseName: string
  targetWeight: number
  unit: WeightUnit
  targetWeightKg: number
  targetReps: number
  completedAt: string | null
  completedMilestoneId: string | null
  createdAt: string
}
