import {
  chordAt,
  isBeat,
  midiFrequency,
  notesAt,
  secondsPerStep,
} from './story-music'
import type { MusicSection } from './story-music'

const lookaheadSeconds = 0.2
const schedulerMs = 50

export interface StoryAudio {
  unlock: () => void
  setMuted: (muted: boolean) => void
  setSection: (section: MusicSection) => void
  slideChange: () => void
  finale: () => void
  close: () => void
}

export function createStoryAudio(
  muted: boolean,
  section: MusicSection,
): StoryAudio {
  const context = new AudioContext()
  let isMuted = muted
  if (isMuted) {
    context.suspend()
  }

  const envelope = (start: number, duration: number, volume: number) => {
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    gain.connect(context.destination)
    return gain
  }

  const tone = (
    note: number,
    start: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'triangle',
  ) => {
    const oscillator = context.createOscillator()
    oscillator.type = type
    oscillator.frequency.value = midiFrequency(note)
    oscillator.connect(envelope(start, duration, volume))
    oscillator.start(start)
    oscillator.stop(start + duration + 0.05)
  }

  const kick = (start: number) => {
    const oscillator = context.createOscillator()
    oscillator.frequency.setValueAtTime(150, start)
    oscillator.frequency.exponentialRampToValueAtTime(45, start + 0.12)
    oscillator.connect(envelope(start, 0.2, 0.35))
    oscillator.start(start)
    oscillator.stop(start + 0.25)
  }

  const noise = context.createBuffer(
    1,
    context.sampleRate * 0.05,
    context.sampleRate,
  )
  noise.getChannelData(0).forEach((_, i, samples) => {
    samples[i] = Math.random() * 2 - 1
  })

  const hat = (start: number) => {
    const source = context.createBufferSource()
    const filter = context.createBiquadFilter()
    source.buffer = noise
    filter.type = 'highpass'
    filter.frequency.value = 7000
    source.connect(filter).connect(envelope(start, 0.04, 0.05))
    source.start(start)
  }

  let current = section
  let pending = section
  let step = 0
  let nextStepAt = context.currentTime
  const timer = setInterval(() => {
    nextStepAt = Math.max(nextStepAt, context.currentTime)
    while (nextStepAt < context.currentTime + lookaheadSeconds) {
      if (isBeat(step)) {
        current = pending
      }
      const notes = notesAt(step, current)
      if (notes.melody !== null) {
        tone(
          notes.melody,
          nextStepAt,
          secondsPerStep * current.melodyEvery,
          0.06,
        )
      }
      if (notes.bass !== null) {
        tone(notes.bass, nextStepAt, secondsPerStep * 8, 0.18, 'sine')
      }
      if (notes.kick) {
        kick(nextStepAt)
      }
      if (notes.hat) {
        hat(nextStepAt)
      }
      step++
      nextStepAt += secondsPerStep
    }
  }, schedulerMs)

  return {
    unlock: () => {
      if (!isMuted) {
        context.resume()
      }
    },
    setMuted: (next) => {
      isMuted = next
      if (next) {
        context.suspend()
      } else {
        context.resume()
      }
    },
    setSection: (next) => {
      pending = next
    },
    slideChange: () => {
      if (isMuted) {
        return
      }
      const [, , fifth] = chordAt(step, current.transpose)
      tone(fifth + 24, context.currentTime, 0.18, 0.12, 'sine')
    },
    finale: () => {
      if (isMuted) {
        return
      }
      chordAt(step, current.transpose).forEach((note, i) => {
        tone(note + 12, context.currentTime + i * 0.05, 1.6, 0.1)
      })
    },
    close: () => {
      clearInterval(timer)
      context.close()
    },
  }
}
