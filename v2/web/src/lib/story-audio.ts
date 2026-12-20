import {
  bassNote,
  chordAt,
  melodyNote,
  midiFrequency,
  secondsPerStep,
} from './story-music'

const lookaheadSeconds = 0.2
const schedulerMs = 50

export interface StoryAudio {
  unlock: () => void
  setMuted: (muted: boolean) => void
  slideChange: () => void
  finale: () => void
  close: () => void
}

export function createStoryAudio(muted: boolean): StoryAudio {
  const context = new AudioContext()
  let isMuted = muted
  if (isMuted) {
    context.suspend()
  }

  const tone = (
    note: number,
    start: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'triangle',
  ) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = type
    oscillator.frequency.value = midiFrequency(note)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(start)
    oscillator.stop(start + duration + 0.05)
  }

  let step = 0
  let nextStepAt = context.currentTime
  const timer = setInterval(() => {
    nextStepAt = Math.max(nextStepAt, context.currentTime)
    while (nextStepAt < context.currentTime + lookaheadSeconds) {
      tone(melodyNote(step), nextStepAt, secondsPerStep * 0.9, 0.06)
      const bass = bassNote(step)
      if (bass !== null) {
        tone(bass, nextStepAt, secondsPerStep * 4, 0.18, 'sine')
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
    slideChange: () => {
      if (isMuted) {
        return
      }
      const [, , fifth] = chordAt(step)
      tone(fifth + 24, context.currentTime, 0.18, 0.12, 'sine')
    },
    finale: () => {
      if (isMuted) {
        return
      }
      chordAt(step).forEach((note, i) => {
        tone(note + 12, context.currentTime + i * 0.05, 1.6, 0.1)
      })
    },
    close: () => {
      clearInterval(timer)
      context.close()
    },
  }
}
