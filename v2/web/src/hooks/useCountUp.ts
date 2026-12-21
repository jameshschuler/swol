import { useEffect, useState } from 'react'
import { easeOutCubic } from '#/lib/easing'
import { useMediaQuery } from './useMediaQuery'

const durationMs = 800

export function useCountUp(target: number): number {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (reducedMotion) {
      return
    }
    const start = performance.now()
    let frame = 0
    const tick = (time: number) => {
      const progress = Math.min(1, Math.max(0, (time - start) / durationMs))
      setValue(target * easeOutCubic(progress))
      if (progress < 1) {
        frame = requestAnimationFrame(tick)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, reducedMotion])

  return reducedMotion ? target : value
}
