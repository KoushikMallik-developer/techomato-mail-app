import { render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { makeStore } from '@/app/store'
import { testUser } from '@/test/render'
import { RedirectIfAuthed, RequireAuth } from './guards'

function app(status: 'unknown' | 'anonymous' | 'authenticated', path: string) {
  const store = makeStore({ auth: { status, user: status === 'authenticated' ? testUser : null } })
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/mail/inbox" element={<p>INBOX</p>} />
          </Route>
          <Route element={<RedirectIfAuthed />}>
            <Route path="/login" element={<p>LOGIN</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </Provider>,
  )
}

describe('route guards', () => {
  it('sends anonymous users to sign in', () => {
    app('anonymous', '/mail/inbox')
    expect(screen.getByText('LOGIN')).toBeInTheDocument()
  })
  it('lets signed-in users through and keeps them off the login page', () => {
    app('authenticated', '/login')
    expect(screen.getByText('INBOX')).toBeInTheDocument()
  })
  it('shows a splash while the session is being restored', () => {
    app('unknown', '/mail/inbox')
    expect(screen.getByRole('status', { name: 'Loading Techomato Email' })).toBeInTheDocument()
  })
})
