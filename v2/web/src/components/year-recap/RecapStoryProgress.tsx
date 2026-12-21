import { cn } from '#/lib/utils'

export function RecapStoryProgress({
  count,
  index,
  paused,
  onDone,
}: {
  count: number
  index: number
  paused: boolean
  onDone: () => void
}) {
  return (
    <div className="flex min-w-0 flex-1 gap-1">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="h-2.5 flex-1 overflow-hidden rounded-base border-2 border-border bg-secondary-background"
        >
          <div
            className={cn(
              'h-full origin-left bg-foreground',
              i < index ? 'scale-x-100' : 'scale-x-0',
              i === index && 'animate-story-progress',
              paused && 'paused',
            )}
            onAnimationEnd={i === index ? onDone : undefined}
          />
        </div>
      ))}
    </div>
  )
}
