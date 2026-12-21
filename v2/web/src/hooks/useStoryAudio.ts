import { useEffect, useRef, useState } from 'react'
import { createStoryAudio } from '#/lib/story-audio'
import type { StoryAudio } from '#/lib/story-audio'
import { musicSection } from '#/lib/story-music'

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
  const start = useRef({ muted, section: musicSection(index, count) })

  useEffect(() => {
    const created = createStoryAudio(start.current.muted, start.current.section)
    audio.current = created
    return () => {
      created.close()
      audio.current = null
    }
  }, [])

  useEffect(() => {
    audio.current?.setSection(musicSection(index, count))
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
