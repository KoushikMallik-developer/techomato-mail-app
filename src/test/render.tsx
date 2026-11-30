import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { makeStore, type RootState } from '@/app/store'
import type { User } from '@/features/auth/types'

export const testUser: User = {
  id: 'u1',
  username: 'john.doe',
  email: 'john.doe@techomato.com',
  full_name: 'John Doe',
  recovery_email: 'john@example.org',
  phone: null,
  role: 'user',
  status: 'active',
  mailbox_status: 'not_provisioned',
  created_at: '2026-11-30T00:00:00Z',
  profile: { display_name: 'John Doe', timezone: 'UTC', language: 'en', theme: 'light', density: 'default', signature_html: null, page_size: 50 },
}

/** Renders `ui` at `path` inside a fresh store; extra routes let tests assert navigation. */
export function renderAt(
  ui: ReactElement,
  { path = '/', route, state, routes = {} }: { path?: string; route?: string; state?: Partial<RootState>; routes?: Record<string, ReactElement> } = {},
) {
  const store = makeStore(state)
  const result = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={route ?? path.split('?')[0]} element={ui} />
          {Object.entries(routes).map(([p, el]) => (
            <Route key={p} path={p} element={el} />
          ))}
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
  return { store, ...result }
}
