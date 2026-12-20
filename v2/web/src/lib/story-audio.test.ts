import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStoryAudio } from './story-audio'

const param = () => ({
  value: 0,
  setValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
})

class FakeAudioContext {
  static last: FakeAudioContext
  currentTime = 0
  destination = {}
  tones: number[] = []
  resume = vi.fn()
  suspend = vi.fn()
  close = vi.fn()

  constructor() {
    FakeAudioContext.last = this
  }

  createGain() {
    return { gain: param(), connect: (node: unknown) => node }
  }

  createOscillator() {
    const frequency = param()
    return {
      type: 'sine',
      frequency,
      connect: (node: unknown) => node,
      start: () => this.tones.push(frequency.value),
      stop: vi.fn(),
    }
  }
}

const context = () => FakeAudioContext.last

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('AudioContext', FakeAudioContext)
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('createStoryAudio', () => {
  it('schedules melody and bass notes ahead of time', () => {
    createStoryAudio(false)
    vi.advanceTimersByTime(50)
    expect(context().tones.length).toBeGreaterThanOrEqual(2)
  })

  it('plays a chime on each slide change', () => {
    createStoryAudio(false).slideChange()
    expect(context().tones).toHaveLength(1)
  })

  it('strums the whole chord for the finale', () => {
    createStoryAudio(false).finale()
    expect(context().tones).toHaveLength(3)
  })

  it('starts suspended and silent when muted', () => {
    const audio = createStoryAudio(true)
    audio.slideChange()
    audio.finale()
    audio.unlock()
    expect(context().suspend).toHaveBeenCalled()
    expect(context().resume).not.toHaveBeenCalled()
    expect(context().tones).toEqual([])
  })

  it('resumes on unlock when sound is on', () => {
    createStoryAudio(false).unlock()
    expect(context().resume).toHaveBeenCalledOnce()
  })

  it('suspends when muted and resumes when unmuted', () => {
    const audio = createStoryAudio(false)
    audio.setMuted(true)
    expect(context().suspend).toHaveBeenCalledOnce()
    audio.setMuted(false)
    expect(context().resume).toHaveBeenCalledOnce()
  })

  it('stops scheduling and closes the context on close', () => {
    createStoryAudio(false).close()
    vi.advanceTimersByTime(500)
    expect(context().tones).toEqual([])
    expect(context().close).toHaveBeenCalledOnce()
  })
})
