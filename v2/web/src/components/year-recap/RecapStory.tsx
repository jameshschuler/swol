import type { ReactNode } from 'react'
import { RotateCcw, Volume2, VolumeOff, X } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { useStory } from '#/hooks/useStory'
import { useStoryAudio } from '#/hooks/useStoryAudio'
import { RecapStoryProgress } from './RecapStoryProgress'

export function RecapStory({
  label,
  slides,
  onClose,
}: {
  label: string
  slides: ReactNode[]
  onClose: () => void
}) {
  const { index, paused, next, restart, pointerHandlers } = useStory(
    slides.length,
    onClose,
  )
  const { muted, toggleMuted, unlock } = useStoryAudio(index, slides.length)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background md:bg-overlay md:p-6">
      <section
        aria-roledescription="carousel"
        aria-label={label}
        onPointerUpCapture={unlock}
        className="relative h-dvh w-full overflow-hidden md:h-[min(100%,780px)] md:max-w-sm md:rounded-base md:border-2 md:border-border md:shadow-shadow"
      >
        <div className="absolute inset-x-0 top-0 z-10 flex items-center gap-3 p-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
          <RecapStoryProgress
            count={slides.length}
            index={index}
            paused={paused}
            onDone={next}
          />
          {index === slides.length - 1 && (
            <Button
              variant="neutral"
              size="icon-sm"
              aria-label="Replay recap"
              onClick={restart}
            >
              <RotateCcw />
            </Button>
          )}
          <Button
            variant="neutral"
            size="icon-sm"
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            aria-pressed={!muted}
            onClick={toggleMuted}
          >
            {muted ? <VolumeOff /> : <Volume2 />}
          </Button>
          <Button
            variant="neutral"
            size="icon-sm"
            aria-label="Close recap"
            onClick={onClose}
          >
            <X />
          </Button>
        </div>
        <div
          key={index}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${slides.length}`}
          className="h-full touch-none select-none [-webkit-touch-callout:none]"
          {...pointerHandlers}
        >
          {slides[index]}
        </div>
      </section>
    </div>
  )
}
