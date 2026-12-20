import type { ReactNode } from 'react'
import { cn } from '#/lib/utils'
import { slideRevealClass, slideToneClass } from './year-recap-styles'
import type { SlideTone } from './year-recap-styles'

export function RecapSlide({
  tone,
  children,
}: {
  tone: SlideTone
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'flex h-full flex-col justify-center gap-4 px-6 pt-20 pb-12',
        slideToneClass[tone],
        slideRevealClass,
      )}
    >
      {children}
    </div>
  )
}
