import { useEffect, useRef } from 'react'
import { mailApi } from './mailApi'

const KEY = 'email.sound'

export function soundEnabled() {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

export function setSoundEnabled(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off')
  } catch {
    /* storage blocked: the sound stays on */
  }
}

let audio: AudioContext | undefined

/** Browsers only allow sound after the user has clicked or typed on the page. */
function unlock() {
  if (typeof AudioContext === 'undefined') return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}

/** Two short rising notes, synthesised so there is no audio file to ship. */
export function playChime() {
  unlock()
  if (!audio || audio.state !== 'running') return
  const start = audio.currentTime
  for (const [note, delay] of [[880, 0], [1318.5, 0.12]]) {
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.value = note
    volume.gain.setValueAtTime(0.0001, start + delay)
    volume.gain.exponentialRampToValueAtTime(0.2, start + delay + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, start + delay + 0.35)
    tone.connect(volume).connect(audio.destination)
    tone.start(start + delay)
    tone.stop(start + delay + 0.4)
  }
}

/**
 * Chimes when an unread message with a higher UID than any seen so far reaches the Inbox. Live updates refetch
 * this query at once; polling covers a dropped connection.
 * shortcut: every open tab chimes; elect one tab (Web Locks) if that bothers people.
 */
export function useNewMailSound(enabled: boolean) {
  const { data } = mailApi.useMessagesQuery({ folder: 'INBOX', limit: 1 }, { skip: !enabled, pollingInterval: 60_000 })
  const highest = useRef<number | null>(null) // null until the first answer: mail already there is not new

  useEffect(() => {
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  useEffect(() => {
    if (!data) return
    const top = data.messages[0]
    if (highest.current !== null && top && top.uid > highest.current && !top.seen && soundEnabled()) playChime()
    highest.current = Math.max(highest.current ?? 0, top?.uid ?? 0)
  }, [data])
}
