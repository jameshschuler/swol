import { describe, expect, it } from 'vitest'
import {
  chordAt,
  isBeat,
  midiFrequency,
  musicSection,
  notesAt,
} from './story-music'
import type { MusicSection } from './story-music'

const full: MusicSection = {
  melodyEvery: 1,
  kick: true,
  hats: true,
  transpose: 0,
}

describe('midiFrequency', () => {
  it.each([
    [69, 440],
    [81, 880],
    [57, 220],
  ])('tunes note %i to %d Hz', (note, expected) => {
    expect(midiFrequency(note)).toBeCloseTo(expected)
  })
})

describe('musicSection', () => {
  it('starts sparse with no drums in the home key', () => {
    expect(musicSection(0, 9)).toEqual({
      melodyEvery: 4,
      kick: false,
      hats: false,
      transpose: 0,
    })
  })

  it('adds the kick and a faster melody a quarter of the way in', () => {
    expect(musicSection(2, 9)).toEqual({
      melodyEvery: 2,
      kick: true,
      hats: false,
      transpose: 0,
    })
  })

  it('adds hats halfway through', () => {
    expect(musicSection(4, 9).hats).toBe(true)
  })

  it('doubles the melody and steps up a key for the last quarter', () => {
    expect(musicSection(8, 9)).toEqual({ ...full, transpose: 2 })
  })

  it('stays on the opening section for a single slide', () => {
    expect(musicSection(0, 1)).toEqual(musicSection(0, 9))
  })
})

describe('isBeat', () => {
  it('lands on every fourth step', () => {
    expect([0, 1, 4, 6, 8].map(isBeat)).toEqual([
      true,
      false,
      true,
      false,
      true,
    ])
  })
})

describe('chordAt', () => {
  it('holds each chord for a bar and loops after four', () => {
    expect(chordAt(0, 0)).toEqual([60, 64, 67])
    expect(chordAt(15, 0)).toEqual([60, 64, 67])
    expect(chordAt(16, 0)).toEqual([55, 59, 62])
    expect(chordAt(64, 0)).toEqual([60, 64, 67])
  })

  it('transposes every note', () => {
    expect(chordAt(0, 2)).toEqual([62, 66, 69])
  })
})

describe('notesAt', () => {
  it('climbs and falls through the chord an octave up', () => {
    expect([0, 1, 2, 3, 4].map((step) => notesAt(step, full).melody)).toEqual([
      72, 76, 79, 76, 72,
    ])
  })

  it('only plays the melody on its own spacing', () => {
    const sparse = musicSection(0, 9)
    expect(
      [0, 1, 2, 3, 4, 8].map((step) => notesAt(step, sparse).melody),
    ).toEqual([72, null, null, null, 76, 79])
  })

  it('plays the root two octaves down every two beats', () => {
    expect(notesAt(0, full).bass).toBe(36)
    expect(notesAt(4, full).bass).toBeNull()
    expect(notesAt(16, full).bass).toBe(31)
  })

  it('puts the kick on the beat and the hat between beats', () => {
    expect(notesAt(0, full)).toMatchObject({ kick: true, hat: false })
    expect(notesAt(2, full)).toMatchObject({ kick: false, hat: true })
  })

  it('leaves the drums out when the section has none', () => {
    const quiet = musicSection(0, 9)
    expect(notesAt(0, quiet).kick).toBe(false)
    expect(notesAt(2, quiet).hat).toBe(false)
  })
})
