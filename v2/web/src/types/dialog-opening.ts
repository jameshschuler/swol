import type { ReactElement, RefObject } from 'react'

export type DialogOpening =
  | {
      trigger: ReactElement
      open?: never
      onOpenChange?: never
      finalFocus?: never
    }
  | {
      trigger?: never
      open: boolean
      onOpenChange: (open: boolean) => void
      finalFocus: RefObject<HTMLElement | null>
    }
