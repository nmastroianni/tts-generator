'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader2, Play, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Props = {
  /** The voice's sample clip from Microsoft, or undefined when it has none. */
  sampleUrl?: string
  /** The voice's spoken name, such as "Amber, female". */
  voiceLabel: string
  announce: (message: string) => void
}

type State = 'idle' | 'loading' | 'playing'

/**
 * Plays Microsoft's own sample clip for a voice. The clip is a fixed sentence
 * hosted by Microsoft, so playing it sends no text to the speech service and
 * uses none of the monthly character allowance. The clip only downloads when
 * the button is pressed.
 */
export function VoiceSampleButton({ sampleUrl, voiceLabel, announce }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [state, setState] = useState<State>('idle')
  const announceRef = useRef(announce)
  useEffect(() => {
    announceRef.current = announce
  })

  // Stop and release the clip when the voice changes or the form goes away,
  // so a sample never keeps playing under a different voice's name.
  useEffect(() => {
    return () => {
      const audio = audioRef.current
      if (audio) {
        if (!audio.paused) announceRef.current('Sample stopped.')
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
      }
      audioRef.current = null
      setState('idle')
    }
  }, [sampleUrl])

  if (!sampleUrl) return null

  const stop = () => {
    audioRef.current?.pause()
    if (audioRef.current) audioRef.current.currentTime = 0
    setState('idle')
    announce('Sample stopped.')
  }

  const play = async () => {
    let audio = audioRef.current
    if (!audio) {
      audio = new Audio()
      audio.preload = 'none'
      audio.src = sampleUrl
      audio.addEventListener('ended', () => {
        setState('idle')
        announce('Sample finished.')
      })
      audioRef.current = audio
    }
    setState('loading')
    announce(`Loading a sample of ${voiceLabel}.`)
    try {
      // A finished clip starts again from the beginning; stop() rewinds.
      await audio.play()
      if (audioRef.current === audio) {
        setState('playing')
        announce(`Playing a sample of ${voiceLabel}.`)
      }
    } catch {
      if (audioRef.current === audio) {
        setState('idle')
        announce(
          'The sample could not be played. Try the Microsoft Voice Gallery link instead.'
        )
      }
    }
  }

  const playing = state === 'playing'
  const loading = state === 'loading'

  return (
    <Button
      type="button"
      variant="outline"
      className="border-input"
      // Not `disabled` while loading: that would drop keyboard focus.
      onClick={loading ? undefined : playing ? stop : play}
      aria-disabled={loading || undefined}
      // The visible text starts the name, so voice control users can say it.
      aria-label={
        playing ? `Stop sample of ${voiceLabel}` : `Play sample of ${voiceLabel}`
      }
    >
      {loading ? (
        <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
      ) : playing ? (
        <Square aria-hidden="true" className="mr-2 h-4 w-4" />
      ) : (
        <Play aria-hidden="true" className="mr-2 h-4 w-4" />
      )}
      {playing ? 'Stop sample' : 'Play sample'}
    </Button>
  )
}
