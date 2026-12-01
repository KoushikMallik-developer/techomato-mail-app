import { expect, it } from 'vitest'
import { RECENT_SEARCHES_KEY } from '@/components/layout/SearchBox'
import { sessionExpired } from '@/features/auth/authSlice'
import { makeStore } from './store'

it('forgets recent searches when the session ends', () => {
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(['from:hr salary']))
  makeStore().dispatch(sessionExpired())
  expect(localStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull()
})
