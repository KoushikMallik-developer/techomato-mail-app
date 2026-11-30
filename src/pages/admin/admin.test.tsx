import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import { RequireAdmin } from '@/routes/guards'
import { renderAt, testUser } from '@/test/render'
import AdminPage from './AdminPage'

const invite = {
  id: 'i1', note: 'for Bo', state: 'active', created_at: '2026-12-01T10:00:00Z', expires_at: '2026-12-08T10:00:00Z',
  created_by_email: 'me@techomato.com', used_by_email: null, used_at: null,
}
const target = { ...testUser, id: 'u2', full_name: 'Sam Spam', email: 'sam@techomato.com', mailbox_status: 'ready' as const }

beforeEach(() => {
  vi.spyOn(api, 'request').mockImplementation((async (cfg: { url: string; method?: string }) => {
    if (cfg.url === '/admin/users') return { data: { items: [target], total: 1 } }
    if (cfg.url === '/admin/users/u2' && cfg.method === 'patch') return { data: {} }
    if (cfg.url === '/admin/users/u2') {
      return { data: { ...target, mailbox_error: null, last_login_at: null, sessions: [], sent_today: 120, daily_send_limit: null, sending_disabled: false } }
    }
    if (cfg.url === '/admin/audit') return { data: { items: [], total: 0 } }
    if (cfg.url === '/admin/invites' && cfg.method === 'post') {
      return { data: { ...invite, id: 'i2', note: 'Ana', link: 'http://app.test/signup?invite=secret-token' } }
    }
    if (cfg.url === '/admin/invites') return { data: { mode: 'invite', items: [invite] } }
    if (cfg.url === '/admin/invites/i1') return { data: null }
    if (cfg.url === '/admin/registration') return { data: { mode: 'open' } }
    throw new Error(`unexpected ${cfg.url}`)
  }) as never)
})
afterEach(() => vi.restoreAllMocks())

const renderAdmin = (path: string, role: 'user' | 'admin' | 'super_admin') =>
  renderAt(
    <Routes>
      <Route element={<RequireAdmin />}>
        <Route path=":tab" element={<AdminPage />} />
        <Route path=":tab/:id" element={<AdminPage />} />
      </Route>
    </Routes>,
    { path, route: '/admin/*', state: { auth: { status: 'authenticated', user: { ...testUser, role } } }, routes: { '/mail/inbox': <p>inbox</p> } },
  )

describe('admin console', () => {
  it('is out of reach for regular users', async () => {
    renderAdmin('/admin/users', 'user')
    expect(await screen.findByText('inbox')).toBeInTheDocument()
  })

  it('lists users and suspends one with a reason', async () => {
    renderAdmin('/admin/users', 'admin')
    await userEvent.click(await screen.findByText('Sam Spam'))
    await userEvent.type(await screen.findByLabelText(/Reason/), 'spam complaints')
    await userEvent.click(screen.getByRole('button', { name: 'Suspend account' }))
    expect(api.request).toHaveBeenCalledWith(
      expect.objectContaining({ url: '/admin/users/u2', method: 'patch', data: { status: 'suspended', reason: 'spam complaints' } }),
    )
  })

  it('lets a super admin turn invite-only sign-up off, after confirming', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderAdmin('/admin/invites', 'super_admin')
    const toggle = await screen.findByRole('switch', { name: 'Invite-only sign-up' })
    expect(toggle).toBeChecked()
    await userEvent.click(toggle)
    expect(window.confirm).toHaveBeenCalled()
    expect(api.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/admin/registration', method: 'put', data: { mode: 'open' } }))
  })

  it('shows the sign-up switch to plain admins, but locked', async () => {
    renderAdmin('/admin/invites', 'admin')
    expect(await screen.findByRole('switch', { name: 'Invite-only sign-up' })).toBeDisabled()
    expect(screen.getByText(/Only a super admin can change this/)).toBeInTheDocument()
  })

  it('creates an invite, shows its link once, and revokes another', async () => {
    renderAdmin('/admin/invites', 'admin')
    expect(await screen.findByText(/Sign-up is invite-only/)).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText(/Who is it for/), 'Ana')
    await userEvent.click(screen.getByRole('button', { name: 'Create invite link' }))
    expect(await screen.findByLabelText('Invite link')).toHaveValue('http://app.test/signup?invite=secret-token')
    expect(api.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/admin/invites', method: 'post', data: { note: 'Ana', expires_days: 7 } }))

    await userEvent.click(screen.getByRole('button', { name: 'Revoke' }))
    expect(api.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/admin/invites/i1', method: 'delete' }))
  })
})
