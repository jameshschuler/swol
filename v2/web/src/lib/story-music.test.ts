import { describe, expect, it } from 'vitest'
import { bassNote, chordAt, melodyNote, midiFrequency } from './story-music'

describe('midiFrequency', () => {
  it.each([
    [69, 440],
    [81, 880],
    [57, 220],
  ])('tunes note %i to %d Hz', (note, expected) => {
    expect(midiFrequency(note)).toBeCloseTo(expected)
  })
})

describe('chordAt', () => {
  it('holds each chord for a bar and loops after four', () => {
    expect(chordAt(0)).toEqual([60, 64, 67])
    expect(chordAt(7)).toEqual([60, 64, 67])
    expect(chordAt(8)).toEqual([55, 59, 62])
    expect(chordAt(32)).toEqual([60, 64, 67])
  })
})

describe('melodyNote', () => {
  it('climbs and falls through the chord an octave up', () => {
    expect([0, 1, 2, 3, 4].map(melodyNote)).toEqual([72, 76, 79, 76, 72])
  })
})

describe('bassNote', () => {
  it('plays the root two octaves down on every fourth step', () => {
    expect(bassNote(0)).toBe(36)
    expect(bassNote(1)).toBeNull()
    expect(bassNote(12)).toBe(31)
  })
})
