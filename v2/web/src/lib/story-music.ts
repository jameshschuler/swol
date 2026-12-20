const progression = [
  [60, 64, 67],
  [55, 59, 62],
  [57, 60, 64],
  [53, 57, 60],
]
const arpeggio = [0, 1, 2, 1]
const stepsPerChord = 8
const tempo = 112

export const secondsPerStep = 60 / tempo / 2

export function midiFrequency(note: number): number {
  return 440 * 2 ** ((note - 69) / 12)
}

export function chordAt(step: number): number[] {
  return progression[Math.floor(step / stepsPerChord) % progression.length]
}

export function melodyNote(step: number): number {
  return chordAt(step)[arpeggio[step % arpeggio.length]] + 12
}

export function bassNote(step: number): number | null {
  return step % 4 === 0 ? chordAt(step)[0] - 24 : null
}
