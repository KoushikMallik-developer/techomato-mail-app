import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MailboxPage from '@/pages/mail/MailboxPage'
import { renderAt, testUser } from '@/test/render'
import MailLayout from './MailLayout'

function renderShell() {
  return renderAt(
    <Routes>
      <Route element={<MailLayout />}>
        <Route path=":folder" element={<MailboxPage />} />
      </Route>
    </Routes>,
    { path: '/mail/inbox', route: '/mail/*', state: { auth: { status: 'authenticated', user: testUser } } },
  )
}

const setViewport = (mobile: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (q: string) => ({ matches: mobile && q.includes('max-width'), media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList,
  )

describe('MailLayout', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the Gmail shell: folders, compose, search and mailbox setup state', async () => {
    setViewport(false)
    renderShell()
    const nav = await screen.findByRole('navigation', { name: 'Mailbox' })
    expect(within(nav).getByRole('link', { name: /Inbox/ })).toHaveClass('bg-primary-container')
    expect(within(nav).getByRole('button', { name: 'Compose' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search mail' })).toBeInTheDocument()
    expect(await screen.findByText('Your mailbox is being set up')).toBeInTheDocument()
  })

  it('compose explains the mailbox is not ready yet', async () => {
    setViewport(false)
    const { store } = renderShell()
    const nav = await screen.findByRole('navigation', { name: 'Mailbox' })
    await userEvent.click(within(nav).getByRole('button', { name: 'Compose' }))
    expect(store.getState().toasts[0].message).toMatch(/still being set up/)
  })

  it('collapses the rail on desktop and opens a drawer on mobile', async () => {
    setViewport(false)
    renderShell()
    const menu = await screen.findByRole('button', { name: 'Main menu' })
    expect(menu).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(menu)
    expect(menu).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Compose')).not.toBeInTheDocument() // icon-only rail

    setViewport(true)
    await userEvent.click(menu)
    expect(screen.getByRole('button', { name: 'Close menu' })).toBeInTheDocument()
    expect(screen.getAllByRole('navigation', { name: 'Mailbox' })).toHaveLength(2) // rail + drawer
  })
})
