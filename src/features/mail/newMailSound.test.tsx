import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Provider } from 'react-redux'
import { afterEach, expect, it, vi } from 'vitest'
import { makeStore } from '@/app/store'
import { api } from '@/lib/api'
import { mailApi } from './mailApi'
import { setSoundEnabled, useNewMailSound } from './newMailSound'

const started = vi.fn()
class FakeAudio {
  state = 'running'
  currentTime = 0
  destination = {}
  createOscillator = () => ({ frequency: { value: 0 }, connect: (n: unknown) => n, start: started, stop: () => {} })
  createGain = () => ({ gain: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

it('chimes only for new unread mail, and not when switched off', async () => {
  vi.stubGlobal('AudioContext', FakeAudio)
  let top = { uid: 5, seen: false }
  const request = vi.spyOn(api, 'request').mockImplementation(async () => ({ data: { messages: [top], total: 1, offset: 0, next_cursor: null } }))
  const store = makeStore()
  renderHook(() => useNewMailSound(true), { wrapper: ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider> })
  const arrive = async (next: typeof top) => {
    const calls = request.mock.calls.length
    top = next
    store.dispatch(mailApi.util.invalidateTags(['List']))
    await waitFor(() => expect(request.mock.calls.length).toBeGreaterThan(calls))
    await new Promise((r) => setTimeout(r, 20))
  }
  await waitFor(() => expect(request).toHaveBeenCalled())
  await new Promise((r) => setTimeout(r, 20))
  expect(started).not.toHaveBeenCalled() // already there when the app opened

  await arrive({ uid: 6, seen: false })
  expect(started).toHaveBeenCalledTimes(2) // two notes
  await arrive({ uid: 4, seen: false }) // the newest was deleted
  await arrive({ uid: 7, seen: true }) // already read elsewhere
  setSoundEnabled(false)
  await arrive({ uid: 8, seen: false })
  expect(started).toHaveBeenCalledTimes(2)
})
