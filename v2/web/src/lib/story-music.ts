const progression = [
  [60, 64, 67],
  [55, 59, 62],
  [57, 60, 64],
  [53, 57, 60],
]
const arpeggio = [0, 1, 2, 1]
const stepsPerBeat = 4
const stepsPerChord = 16
const tempo = 112

export const secondsPerStep = 60 / tempo / stepsPerBeat

export interface MusicSection {
  melodyEvery: number
  kick: boolean
  hats: boolean
  transpose: number
}

export interface StepNotes {
  melody: number | null
  bass: number | null
  kick: boolean
  hat: boolean
}

export function midiFrequency(note: number): number {
  return 440 * 2 ** ((note - 69) / 12)
}

export function musicSection(index: number, count: number): MusicSection {
  const progress = count > 1 ? index / (count - 1) : 0
  return {
    melodyEvery: progress < 0.25 ? 4 : progress < 0.75 ? 2 : 1,
    kick: progress >= 0.25,
    hats: progress >= 0.5,
    transpose: progress >= 0.75 ? 2 : 0,
  }
}

export function isBeat(step: number): boolean {
  return step % stepsPerBeat === 0
}

export function chordAt(step: number, transpose: number): number[] {
  return progression[Math.floor(step / stepsPerChord) % progression.length].map(
    (note) => note + transpose,
  )
}

export function notesAt(step: number, section: MusicSection): StepNotes {
  const chord = chordAt(step, section.transpose)
  const plays = step % section.melodyEvery === 0
  return {
    melody: plays
      ? chord[arpeggio[(step / section.melodyEvery) % arpeggio.length]] + 12
      : null,
    bass: step % (stepsPerBeat * 2) === 0 ? chord[0] - 24 : null,
    kick: section.kick && isBeat(step),
    hat: section.hats && step % stepsPerBeat === stepsPerBeat / 2,
  }
}
