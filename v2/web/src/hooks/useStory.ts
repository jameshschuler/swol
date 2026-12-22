import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { storyStep } from '#/lib/story-gesture'
import type { StoryPress } from '#/lib/story-gesture'

const pressOf = (event: PointerEvent<HTMLElement>): StoryPress => ({
  x: event.clientX,
  y: event.clientY,
  time: event.timeStamp,
})

export function useStory(count: number, onClose: () => void) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const pressed = useRef<StoryPress | null>(null)

  const next = useCallback(
    () => setIndex((current) => Math.min(current + 1, count - 1)),
    [count],
  )
  const previous = useCallback(
    () => setIndex((current) => Math.max(current - 1, 0)),
    [],
  )

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        next()
      }
      if (event.key === 'ArrowLeft') {
        previous()
      }
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [next, previous, onClose])

  const pointerHandlers = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId)
      pressed.current = pressOf(event)
      setPaused(true)
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const press = pressed.current
      pressed.current = null
      setPaused(false)
      if (!press) {
        return
      }
      const { left, width } = event.currentTarget.getBoundingClientRect()
      const step = storyStep(press, pressOf(event), left, width)
      if (step === 'previous') {
        previous()
      }
      if (step === 'next') {
        next()
      }
    },
    onPointerCancel: () => {
      pressed.current = null
      setPaused(false)
    },
  }

  const restart = () => setIndex(0)

  return {
    index: Math.min(index, count - 1),
    paused,
    next,
    restart,
    pointerHandlers,
  }
}
