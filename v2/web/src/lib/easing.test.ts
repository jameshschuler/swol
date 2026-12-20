import { describe, expect, it } from 'vitest'
import { easeOutCubic } from './easing'

describe('easeOutCubic', () => {
  it.each([
    [0, 0],
    [0.5, 0.875],
    [1, 1],
  ])('eases %d to %d', (progress, expected) => {
    expect(easeOutCubic(progress)).toBe(expected)
  })
})
