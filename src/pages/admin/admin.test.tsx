import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import { RequireAdmin } from '@/routes/guards'
import { renderAt, testUser } from '@/test/render'
import AdminPage from './AdminPage'

const target = { ...testUser, id: 'u2', full_name: 'Sam Spam', email: 'sam@techomato.com', mailbox_status: 'ready' as const }
const detail = { mailbox_error: null, last_login_at: null, sessions: [], sent_today: 0, daily_send_limit: null, sending_disabled: false }
const ana = {
  ...testUser, ...detail, id: 'u3', full_name: 'Ana Gomez', email: 'ana.gomez@techomato.com', recovery_email: 'ana@example.org',
  status: 'pending_verification', mailbox_status: 'not_provisioned',
}

beforeEach(() => {
  vi.spyOn(api, 'request').mockImplementation((async (cfg: { url: string; method?: string }) => {
    if (cfg.url === '/admin/users' && cfg.method === 'post') return { data: ana }
    if (cfg.url === '/admin/users') return { data: { items: [target], total: 1 } }
    if (cfg.url === '/admin/users/u3') return { data: ana }
    if (cfg.url === '/admin/users/u3/resend-setup') return { data: null }
    if (cfg.url === '/admin/announcements/launch/preview')
      return { data: { subject: 'Techomato Email is live', html: '<p>Hello</p>', from: 'Techomato Email <no-reply@techomato.com>', reply_to: 'boss@techomato.com' } }
    if (cfg.url === '/admin/announcements/launch') return { data: { sent: ((cfg as { data?: unknown }).data as { recipients: string[] }).recipients.length } }
    if (cfg.url === '/admin/users/u2' && cfg.method === 'patch') return { data: {} }
    if (cfg.url === '/admin/users/u2') {
      return { data: { ...target, ...detail, sent_today: 120 } }
    }
    if (cfg.url === '/admin/audit') return { data: { items: [], total: 0 } }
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

  it('creates a user, which emails the setup link, and opens the pending account', async () => {
    renderAdmin('/admin/users', 'admin')
    await userEvent.click(await screen.findByRole('button', { name: 'New user' }))
    await userEvent.type(screen.getByLabelText('Full name'), 'Ana Gomez')
    await userEvent.type(screen.getByLabelText('Techomato email'), 'Ana.Gomez@techomato.com')
    await userEvent.type(screen.getByLabelText('Recovery email'), 'ana@example.org')
    // jsdom can't open a native <dialog>, so its contents count as hidden there
    await userEvent.click(screen.getByRole('button', { name: 'Create user', hidden: true }))
    expect(api.request).toHaveBeenCalledWith(
      expect.objectContaining({ url: '/admin/users', method: 'post', data: { full_name: 'Ana Gomez', username: 'ana.gomez', recovery_email: 'ana@example.org' } }),
    )
    expect(await screen.findByText(/Waiting for Ana Gomez to set a password/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Resend setup email' }))
    expect(api.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/admin/users/u3/resend-setup', method: 'post' }))
  })

  it('has no sign-up or invite controls any more', async () => {
    renderAdmin('/admin/users', 'super_admin')
    await screen.findByText('Sam Spam')
    expect(screen.queryByRole('link', { name: 'Invites' })).not.toBeInTheDocument()
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
  })

  it('sends the launch email to valid, de-duplicated addresses after confirming', async () => {
    renderAdmin('/admin/announce', 'admin')
    expect(await screen.findByText('Techomato Email <no-reply@techomato.com>')).toBeInTheDocument()
    const box = screen.getByLabelText('Recipients')
    const send = screen.getByRole('button', { name: 'Send launch email' })
    await userEvent.type(box, 'ana@example.org, nope')
    expect(screen.getByText(/Not an email address: nope/)).toBeInTheDocument()
    expect(send).toBeDisabled()
    await userEvent.clear(box)
    await userEvent.type(box, 'ana@example.org{enter}Ana@Example.org, ben@example.org')
    expect(screen.getByText(/^2 addresses/)).toBeInTheDocument()
    await userEvent.click(send)
    await userEvent.click(screen.getByRole('button', { name: 'Send to 2', hidden: true }))
    expect(api.request).toHaveBeenCalledWith(
      expect.objectContaining({ url: '/admin/announcements/launch', method: 'post', data: { recipients: ['ana@example.org', 'ben@example.org'] } }),
    )
  })
})
