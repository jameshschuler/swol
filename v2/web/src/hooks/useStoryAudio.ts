import { useEffect, useRef, useState } from 'react'
import { createStoryAudio } from '#/lib/story-audio'
import type { StoryAudio } from '#/lib/story-audio'

const mutedStorageKey = 'swol-recap-muted'

function readMuted(): boolean {
  try {
    return localStorage.getItem(mutedStorageKey) === 'true'
  } catch {
    return false
  }
}

function writeMuted(muted: boolean) {
  try {
    localStorage.setItem(mutedStorageKey, String(muted))
  } catch {
    return
  }
}

export function useStoryAudio(index: number, count: number) {
  const [muted, setMuted] = useState(readMuted)
  const audio = useRef<StoryAudio | null>(null)
  const startMuted = useRef(muted)

  useEffect(() => {
    const created = createStoryAudio(startMuted.current)
    audio.current = created
    return () => {
      created.close()
      audio.current = null
    }
  }, [])

  useEffect(() => {
    if (index === count - 1) {
      audio.current?.finale()
    } else if (index > 0) {
      audio.current?.slideChange()
    }
  }, [index, count])

  const toggleMuted = () => {
    audio.current?.setMuted(!muted)
    writeMuted(!muted)
    setMuted(!muted)
  }

  const unlock = () => audio.current?.unlock()

  return { muted, toggleMuted, unlock }
}
