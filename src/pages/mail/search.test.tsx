import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/api'
import { renderAt, testUser } from '@/test/render'
import MailboxPage from './MailboxPage'
import SearchPage from './SearchPage'

const folders = [
  { name: 'INBOX', role: 'inbox', delimiter: '.', total: 2, unread: 0 },
  { name: 'Archive', role: 'archive', delimiter: '.', total: 1, unread: 0 },
  { name: 'Trash', role: 'trash', delimiter: '.', total: 3, unread: 0 },
  { name: 'Work', role: null, delimiter: '.', total: 1, unread: 0 },
]
const hit = (uid: number, folder: string, subject: string) => ({
  uid, folder, subject, from: [{ name: 'Ann', email: 'ann@example.org' }], to: [], cc: [], date: '2026-11-30T10:00:00+00:00',
  size: 1, snippet: '', seen: true, flagged: true, answered: false, has_attachments: false,
})

beforeEach(() => {
  vi.spyOn(api, 'request').mockImplementation((async (cfg: { url: string; params?: { q?: string } }) => {
    if (cfg.url === '/mail/folders') return { data: { folders } }
    if (cfg.url === '/mail/search') {
      const binned = cfg.params?.q?.includes('trash') ? [hit(5, 'Trash', 'Binned')] : []
      return { data: { messages: [hit(4, 'Work', `Hit for ${cfg.params?.q}`), hit(9, 'INBOX', 'Inbox hit'), ...binned], total: 2 + binned.length } }
    }
    if (cfg.url === '/mail/messages/delete') return { data: { result: 'deleted', folder: null, uids: [] } }
    if (cfg.url === '/mail/messages') return { data: { messages: [hit(1, 'Trash', 'Old')], total: 1, offset: 0, next_cursor: null } }
    if (cfg.url === '/mail/folders/empty') return { data: { deleted: 3 } }
    throw new Error(`unexpected ${cfg.url}`)
  }) as never)
})
afterEach(() => vi.restoreAllMocks())

const user = { ...testUser, mailbox_status: 'ready' as const }
const renderMail = (path: string) =>
  renderAt(
    <Routes>
      <Route path="search/:q" element={<SearchPage />} />
      <Route path=":folder" element={<MailboxPage />} />
      <Route path="label/:label/:uid" element={<p>opened label message</p>} />
    </Routes>,
    { path, route: '/mail/*', state: { auth: { status: 'authenticated', user } } },
  )

describe('search', () => {
  it('lists hits from every folder with a folder chip and opens them in place', async () => {
    renderMail('/mail/search/from%3Aann')
    const list = await screen.findByRole('list', { name: 'Search results for from:ann' })
    expect(within(list).getByText('Hit for from:ann')).toBeInTheDocument()
    expect(within(list).getByText('Work')).toBeInTheDocument() // chip for mail outside the Inbox
    expect(within(list).queryByText('INBOX')).not.toBeInTheDocument()
    await userEvent.click(within(list).getByText('Hit for from:ann'))
    expect(await screen.findByText('opened label message')).toBeInTheDocument()
  })

  it('Starred is a cross-folder is:starred search', async () => {
    renderMail('/mail/starred')
    expect(await screen.findByText('Hit for is:starred')).toBeInTheDocument()
  })
})

describe('trash', () => {
  it('asks before deleting hits in Trash forever', async () => {
    renderMail('/mail/search/in:trash')
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select: Binned' }))
    await userEvent.click(within(screen.getByRole('toolbar', { name: 'Selected conversations' })).getByRole('button', { name: 'Delete' }))
    expect(screen.getByText('Delete a conversation forever?')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel', hidden: true })) // jsdom: <dialog> content counts as hidden
    expect(api.request).not.toHaveBeenCalledWith(expect.objectContaining({ url: '/mail/messages/delete' }))
  })

  it('empties Trash after confirmation', async () => {
    const { store } = renderMail('/mail/trash')
    await userEvent.click(await screen.findByRole('button', { name: 'Empty Trash now' }))
    await userEvent.click(screen.getByRole('button', { name: 'OK', hidden: true })) // jsdom has no showModal()
    expect(api.request).toHaveBeenCalledWith(expect.objectContaining({ url: '/mail/folders/empty', method: 'post', data: { name: 'Trash' } }))
    await vi.waitFor(() => expect(store.getState().toasts.at(-1)?.message).toBe('3 conversations deleted forever.'))
  })
})
