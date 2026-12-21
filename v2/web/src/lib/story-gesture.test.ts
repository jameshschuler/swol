import { describe, expect, it } from 'vitest'
import { storyStep } from './story-gesture'
import type { StoryPress } from './story-gesture'

const press = { x: 200, y: 400, time: 0 }
const moved = (from: StoryPress, dx: number, dy: number, time = 100) => ({
  x: from.x + dx,
  y: from.y + dy,
  time,
})
const step = (dx: number, dy: number, time?: number) =>
  storyStep(press, moved(press, dx, dy, time), 0, 300)

describe('storyStep', () => {
  it.each([
    [-60, 0, 'next'],
    [60, 0, 'previous'],
    [-60, 30, 'next'],
    [-40, 0, 'next'],
  ] as const)('swipes %i px across, %i down to %s', (dx, dy, expected) => {
    expect(step(dx, dy)).toBe(expected)
  })

  it('counts a slow swipe', () => {
    expect(step(-80, 0, 900)).toBe('next')
  })

  it('ignores a mostly vertical drag', () => {
    expect(step(-50, 90)).toBeNull()
  })

  it('ignores a hold', () => {
    expect(step(0, 0, 400)).toBeNull()
  })

  it('goes back on a tap in the left third', () => {
    const tap = { ...press, x: 50 }
    expect(storyStep(tap, moved(tap, 5, 0), 0, 300)).toBe('previous')
  })

  it('picks the side from where the tap started', () => {
    const tap = { ...press, x: 95 }
    expect(storyStep(tap, moved(tap, 10, 0), 0, 300)).toBe('previous')
  })

  it('goes forward on a tap in the rest', () => {
    expect(step(5, 5)).toBe('next')
  })

  it('measures the tap from the left edge of the story', () => {
    const tap = { x: 450, y: 400, time: 0 }
    expect(storyStep(tap, { ...tap, time: 50 }, 400, 300)).toBe('previous')
  })
})
