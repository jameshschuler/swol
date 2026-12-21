import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createStoryAudio } from './story-audio'
import { musicSection } from './story-music'

const param = () => ({
  value: 0,
  setValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
})

class FakeAudioContext {
  static last: FakeAudioContext
  currentTime = 0
  sampleRate = 1000
  destination = {}
  tones: number[] = []
  hats = 0
  resume = vi.fn()
  suspend = vi.fn()
  close = vi.fn()

  constructor() {
    FakeAudioContext.last = this
  }

  createGain() {
    return { gain: param(), connect: (node: unknown) => node }
  }

  createBuffer(_channels: number, length: number) {
    const samples = new Float32Array(length)
    return { getChannelData: () => samples }
  }

  createBufferSource() {
    return {
      buffer: null,
      connect: (node: unknown) => node,
      start: () => this.hats++,
    }
  }

  createBiquadFilter() {
    return {
      type: 'lowpass',
      frequency: param(),
      connect: (node: unknown) => node,
    }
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
const opening = musicSection(0, 9)
const ending = musicSection(8, 9)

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
    createStoryAudio(false, opening)
    vi.advanceTimersByTime(50)
    expect(context().tones.length).toBeGreaterThanOrEqual(2)
  })

  it('plays a chime on each slide change', () => {
    createStoryAudio(false, opening).slideChange()
    expect(context().tones).toHaveLength(1)
  })

  it('strums the whole chord for the finale', () => {
    createStoryAudio(false, opening).finale()
    expect(context().tones).toHaveLength(3)
  })

  it('starts suspended and silent when muted', () => {
    const audio = createStoryAudio(true, opening)
    audio.slideChange()
    audio.finale()
    audio.unlock()
    expect(context().suspend).toHaveBeenCalled()
    expect(context().resume).not.toHaveBeenCalled()
    expect(context().tones).toEqual([])
  })

  it('resumes on unlock when sound is on', () => {
    createStoryAudio(false, opening).unlock()
    expect(context().resume).toHaveBeenCalledOnce()
  })

  it('suspends when muted and resumes when unmuted', () => {
    const audio = createStoryAudio(false, opening)
    audio.setMuted(true)
    expect(context().suspend).toHaveBeenCalledOnce()
    audio.setMuted(false)
    expect(context().resume).toHaveBeenCalledOnce()
  })

  it('brings in the drums once the section has them', () => {
    const audio = createStoryAudio(false, opening)
    vi.advanceTimersByTime(50)
    expect(context().hats).toBe(0)
    audio.setSection(ending)
    for (const time of [1, 2, 3]) {
      context().currentTime = time
      vi.advanceTimersByTime(50)
    }
    expect(context().hats).toBeGreaterThan(0)
  })

  it('plays the finale in the key the music has moved to', () => {
    const audio = createStoryAudio(false, opening)
    audio.setSection(ending)
    vi.advanceTimersByTime(50)
    context().tones = []
    audio.finale()
    expect(context().tones.map(Math.round)).toEqual([587, 740, 880])
  })

  it('stops scheduling and closes the context on close', () => {
    createStoryAudio(false, opening).close()
    vi.advanceTimersByTime(500)
    expect(context().tones).toEqual([])
    expect(context().close).toHaveBeenCalledOnce()
  })
})
