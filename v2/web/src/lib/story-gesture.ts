export type StoryStep = 'next' | 'previous'

export interface StoryPress {
  x: number
  y: number
  time: number
}

const holdMs = 250
const swipePx = 40

export function storyStep(
  press: StoryPress,
  release: StoryPress,
  left: number,
  width: number,
): StoryStep | null {
  const dx = release.x - press.x
  const dy = release.y - press.y
  if (Math.abs(dx) >= swipePx && Math.abs(dx) > Math.abs(dy)) {
    return dx < 0 ? 'next' : 'previous'
  }
  if (Math.abs(dy) >= swipePx || release.time - press.time > holdMs) {
    return null
  }
  return press.x - left < width / 3 ? 'previous' : 'next'
}
