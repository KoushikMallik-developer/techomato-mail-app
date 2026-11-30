import { useEffect } from 'react'
import { useAppDispatch } from '@/app/store'
import { showToast } from '@/features/ui/toastSlice'
import { api } from '@/lib/api'
import { mailApi } from './mailApi'

type ServerEvent =
  | { type: 'ping' }
  | { type: 'mailbox_changed'; folder: string }
  | { type: 'send_status'; id: string; status: 'accepted' | 'failed' | 'cancelled'; error: string | null }

export function socketUrl(base = api.defaults.baseURL ?? '/api/v1', here = window.location.href) {
  const url = new URL(`${base.replace(/\/$/, '')}/ws`, here)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url.toString()
}

/** Live updates over the API's WebSocket: new mail and send results. Polling stays on as the fallback. */
export function useRealtime(enabled: boolean) {
  const dispatch = useAppDispatch()
  useEffect(() => {
    if (!enabled || typeof WebSocket === 'undefined') return
    let socket: WebSocket | null = null
    let stopped = false
    let retry = 1000
    let timer: ReturnType<typeof setTimeout> | undefined
    let refresh: ReturnType<typeof setTimeout> | undefined

    const onEvent = (e: ServerEvent) => {
      if (e.type === 'mailbox_changed') {
        clearTimeout(refresh) // a burst of new mail → one refetch
        refresh = setTimeout(() => dispatch(mailApi.util.invalidateTags(['Folders', 'List'])), 300)
      } else if (e.type === 'send_status') {
        dispatch(mailApi.util.invalidateTags(['Limits']))
        if (e.status === 'failed') dispatch(showToast(`Your message couldn't be sent. ${e.error ?? ''}`.trim(), 'error'))
      }
    }

    const connect = () => {
      socket = new WebSocket(socketUrl())
      socket.onopen = () => {
        retry = 1000
        dispatch(mailApi.util.invalidateTags(['Folders', 'List'])) // catch up on anything missed while offline
      }
      socket.onmessage = (m) => {
        try {
          onEvent(JSON.parse(String(m.data)) as ServerEvent)
        } catch {
          /* not ours; ignore */
        }
      }
      socket.onclose = async (e) => {
        if (stopped) return
        if (e.code === 4401) {
          // The access cookie expired: any API call refreshes it (or signs the user out if the session is gone).
          await api.get('/users/me').catch(() => undefined)
        }
        timer = setTimeout(connect, retry)
        retry = Math.min(retry * 2, 30_000)
      }
    }
    connect()
    return () => {
      stopped = true
      clearTimeout(timer)
      clearTimeout(refresh)
      socket?.close()
    }
  }, [enabled, dispatch])
}
