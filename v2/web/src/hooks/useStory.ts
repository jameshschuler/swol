import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'

const holdMs = 250

export function useStory(count: number, onClose: () => void) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const pressedAt = useRef(0)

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
      pressedAt.current = event.timeStamp
      setPaused(true)
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      setPaused(false)
      if (event.timeStamp - pressedAt.current > holdMs) {
        return
      }
      const { left, width } = event.currentTarget.getBoundingClientRect()
      if (event.clientX - left < width / 3) {
        previous()
      } else {
        next()
      }
    },
    onPointerCancel: () => setPaused(false),
    onPointerLeave: () => setPaused(false),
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
