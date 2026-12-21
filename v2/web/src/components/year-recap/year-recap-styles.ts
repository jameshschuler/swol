export const slideToneClass = {
  main: 'bg-main text-main-foreground',
  plain: 'bg-background text-foreground',
  card: 'bg-secondary-background text-foreground',
} as const

export type SlideTone = keyof typeof slideToneClass

export const slideRevealClass =
  '*:animate-in *:fade-in *:slide-in-from-bottom-4 *:fill-mode-backwards *:duration-300 *:nth-2:delay-75 *:nth-3:delay-150 *:nth-4:delay-200 *:nth-5:delay-300 *:nth-6:delay-500 motion-reduce:*:animate-none'

export const slideHeadingClass = 'font-heading text-2xl'

export const bigNumberClass = 'font-heading text-7xl leading-none tabular-nums'
