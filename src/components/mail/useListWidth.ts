import { useState } from 'react'

const KEY = 'email.listWidth'
export const LIST_WIDTH = { min: 320, max: 600, initial: 400, step: 16 }
const clamp = (w: number) => Math.round(Math.min(LIST_WIDTH.max, Math.max(LIST_WIDTH.min, w)))

/** The message list's width beside the reading pane: chosen by the user, kept on this device. */
export function useListWidth() {
  const [width, setWidth] = useState(() => {
    try {
      return clamp(Number(localStorage.getItem(KEY)) || LIST_WIDTH.initial)
    } catch {
      return LIST_WIDTH.initial
    }
  })
  const resize = (w: number) => {
    setWidth(clamp(w))
    try {
      localStorage.setItem(KEY, String(clamp(w)))
    } catch {
      /* storage blocked: the width lasts for this page view */
    }
  }
  return [width, resize] as const
}
