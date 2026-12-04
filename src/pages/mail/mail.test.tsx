import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sessionExpired } from '@/features/auth/authSlice'
import { mailApi, type MessageDetail, type MessageSummary } from '@/features/mail/mailApi'
import { toastActions } from '@/features/ui/toastSlice'
import { api } from '@/lib/api'
import { renderAt, testUser } from '@/test/render'
import MailboxPage from './MailboxPage'
import MailView from './MailView'
import MessagePage from './MessagePage'

const folders = [
  { name: 'INBOX', role: 'inbox', delimiter: '.', total: 61, unread: 2 },
  { name: 'Archive', role: 'archive', delimiter: '.', total: 0, unread: 0 },
  { name: 'Trash', role: 'trash', delimiter: '.', total: 0, unread: 0 },
  { name: 'Junk', role: 'junk', delimiter: '.', total: 0, unread: 0 },
]
const msg = (uid: number, over: Partial<MessageSummary> = {}): MessageSummary => ({
  uid, subject: `Subject ${uid}`, from: [{ name: `Sender ${uid}`, email: `s${uid}@example.org` }], to: [], cc: [],
  date: '2026-11-30T10:00:00+00:00', size: 100, snippet: `Snippet ${uid}`, seen: true, flagged: false, answered: false,
  has_attachments: false, ...over,
})
let sender = 's61@example.org'
const detail = (): MessageDetail => ({
  ...msg(61, { subject: 'Rich mail', seen: false, from: [{ name: 'Sender', email: sender }] }), folder: 'INBOX', bcc: [], reply_to: [], message_id: '<x@y>', references: '',
  html: '<p>Hello <b>there</b></p><img src="https://tracker.example/p.gif">', has_remote_content: true,
  attachments: [{ index: 0, filename: 'report.pdf', content_type: 'application/pdf', size: 2048 }],
  to: [{ name: 'John Doe', email: 'john.doe@techomato.com' }],
})

type Req = { url: string; method?: string; data?: Record<string, unknown>; params?: Record<string, unknown> }
const request = () => api.request
let starred: Set<number>

beforeEach(() => {
  starred = new Set()
  sender = 's61@example.org'
  vi.spyOn(api, 'request').mockImplementation((async (cfg: Req) => {
    if (cfg.url === '/mail/folders') return { data: { folders } }
    if (cfg.url === '/mail/messages') {
      const before = cfg.params?.before as number | undefined
      const uids = before ? [11, 10] : [61, 60]
      return { data: { messages: uids.map((u) => msg(u, { seen: u !== 61, flagged: starred.has(u) })), total: 61, offset: before ? 50 : 0, next_cursor: before ? null : 12 } }
    }
    if (cfg.url === '/mail/messages/61') return { data: detail() }
    if (cfg.url === '/mail/search') return { data: { messages: [{ ...msg(61, { seen: false, subject: 'Unread hit' }), folder: 'INBOX' }], total: 1 } }
    if (cfg.url === '/mail/messages/flags' && cfg.data?.flagged !== undefined) {
      ;(cfg.data.uids as number[]).forEach((u) => (cfg.data!.flagged ? starred.add(u) : starred.delete(u)))
    }
    if (cfg.url === '/mail/messages/move') return { data: cfg.data?.to === 'Archive' ? { uids: [7] } : { uids: [] } }
    if (cfg.url === '/mail/messages/delete') return { data: { result: 'deleted', folder: null, uids: [] } }
    if (cfg.url === '/mail/messages/flags') return { data: undefined }
    throw new Error(`unexpected ${cfg.url}`)
  }) as never)
})
afterEach(() => vi.restoreAllMocks())

const readyUser = { ...testUser, mailbox_status: 'ready' as const }
const renderMail = (path: string) =>
  renderAt(
    <Routes>
      <Route path=":folder" element={<MailboxPage />} />
      <Route path=":folder/:uid" element={<MessagePage />} />
    </Routes>,
    { path, route: '/mail/*', state: { auth: { status: 'authenticated', user: readyUser } } },
  )

describe('mailbox list', () => {
  it('shows conversations newest first with unread styling and paging', async () => {
    renderMail('/mail/inbox')
    const list = await screen.findByRole('list', { name: 'Inbox conversations' })
    expect(document.title).toBe('Inbox (2) – Techomato Email')
    const rows = within(list).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(within(rows[0]).getByRole('button', { name: /^Unread, Sender 61, Subject 61/ })).toBeInTheDocument()
    expect(within(rows[0]).getByText('Subject 61')).toHaveClass('font-bold')
    expect(within(rows[1]).getByText('Subject 60')).not.toHaveClass('font-bold')
    expect(screen.getByText('1–2 of 61')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Older' }))
    expect(await screen.findByText('Subject 11')).toBeInTheDocument()
    expect(screen.getByText('51–52 of 61')).toBeInTheDocument()
    expect(request()).toHaveBeenCalledWith(expect.objectContaining({ url: '/mail/messages', params: expect.objectContaining({ folder: 'INBOX', before: 12 }) }))
  })

  it('archives the selection optimistically and confirms with a toast', async () => {
    const { store } = renderMail('/mail/inbox')
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select: Subject 60' }))
    await userEvent.click(within(screen.getByRole('toolbar', { name: 'Selected conversations' })).getByRole('button', { name: 'Archive' }))
    expect(request()).toHaveBeenCalledWith(expect.objectContaining({ url: '/mail/messages/move', method: 'post', data: { folder: 'INBOX', uids: [60], to: 'Archive' } }))
    await waitFor(() => expect(store.getState().toasts.at(-1)?.message).toBe('Conversation archived.'))
  })

  it('undoes an archive by moving the message back with its new UID', async () => {
    const { store } = renderMail('/mail/inbox')
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select: Subject 60' }))
    await userEvent.click(within(screen.getByRole('toolbar', { name: 'Selected conversations' })).getByRole('button', { name: 'Archive' }))
    await waitFor(() => expect(store.getState().toasts.at(-1)?.action).toBe('Undo'))
    toastActions.get(store.getState().toasts.at(-1)!.id)!()
    await waitFor(() =>
      expect(request()).toHaveBeenCalledWith(expect.objectContaining({ url: '/mail/messages/move', data: { folder: 'Archive', uids: [7], to: 'INBOX' } })),
    )
  })

  it('asks before deleting forever from Trash', async () => {
    renderMail('/mail/trash')
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select: Subject 60' }))
    const del = () => within(screen.getByRole('toolbar', { name: 'Selected conversations' })).getByRole('button', { name: 'Delete forever' })
    await userEvent.click(del())
    // jsdom can't open a native <dialog>, so its contents count as hidden there
    await userEvent.click(screen.getByRole('button', { name: 'Cancel', hidden: true }))
    expect(request()).not.toHaveBeenCalledWith(expect.objectContaining({ url: '/mail/messages/delete' }))
    await userEvent.click(del())
    const dialog = screen.getByText('Delete this conversation forever?').closest('dialog')!
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete forever', hidden: true }))
    await waitFor(() => expect(request()).toHaveBeenCalledWith(expect.objectContaining({ url: '/mail/messages/delete', data: { folder: 'Trash', uids: [60] } })))
  })

  it('stars a conversation without opening it', async () => {
    renderMail('/mail/inbox')
    const row = (await screen.findAllByRole('listitem'))[1]
    await userEvent.click(within(row).getAllByRole('button', { name: 'Not starred' })[0])
    await screen.findAllByRole('button', { name: 'Starred' })
    expect(request()).toHaveBeenCalledWith(expect.objectContaining({ url: '/mail/messages/flags', data: { folder: 'INBOX', uids: [60], flagged: true } }))
    expect(within(row).getAllByRole('button', { name: 'Starred' })[0]).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })

  it('filters the folder through a scoped search', async () => {
    renderMail('/mail/inbox')
    await screen.findByText('Subject 61')
    await userEvent.click(screen.getByRole('radio', { name: 'Unread' }))
    expect(await screen.findByText('Unread hit')).toBeInTheDocument()
    expect(request()).toHaveBeenCalledWith(expect.objectContaining({ url: '/mail/search', params: { q: 'in:inbox is:unread' } }))
    expect(screen.getByRole('heading', { name: 'Inbox' })).toBeInTheDocument()
  })

  it('opens a conversation from the list', async () => {
    renderMail('/mail/inbox')
    await userEvent.click(await screen.findByText('Subject 61'))
    expect(await screen.findByRole('heading', { name: /Rich mail/ })).toBeInTheDocument()
  })
})

describe('list width', () => {
  it('resizes from the keyboard within its limits and remembers the choice', async () => {
    renderAt(
      <Routes>
        <Route path=":folder" element={<MailView />}>
          <Route path=":uid" element={<MessagePage />} />
        </Route>
      </Routes>,
      { path: '/mail/inbox', route: '/mail/*', state: { auth: { status: 'authenticated', user: readyUser } } },
    )
    const handle = await screen.findByRole('separator', { name: 'Resize message list' })
    handle.focus()
    await userEvent.keyboard('{End}{ArrowRight}')
    expect(handle).toHaveAttribute('aria-valuenow', '600')
    await userEvent.keyboard('{Home}{ArrowLeft}')
    expect(handle).toHaveAttribute('aria-valuenow', '320')
    await userEvent.keyboard('{ArrowRight}')
    expect(localStorage.getItem('email.listWidth')).toBe('336')
    localStorage.removeItem('email.listWidth')
  })
})

describe('reader', () => {
  it('renders the body in a locked-down iframe and blocks remote images until asked', async () => {
    renderMail('/mail/inbox/61')
    const frame = (await screen.findByTitle('Message body')) as HTMLIFrameElement
    expect(frame.getAttribute('sandbox')).toBe('allow-same-origin allow-popups allow-popups-to-escape-sandbox')
    expect(frame.getAttribute('sandbox')).not.toContain('allow-scripts')
    expect(frame.getAttribute('srcdoc')).toContain("img-src data:\">")
    expect(frame.getAttribute('srcdoc')).toContain('<b>there</b>')
    expect(screen.getByText('to me')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Display images below' }))
    expect(frame.getAttribute('srcdoc')).toContain('img-src data: https: http:')
    expect(screen.queryByText(/Images in this message are hidden/)).not.toBeInTheDocument()
  })

  it('shows images at once for our own domain, but never in Spam', async () => {
    sender = 'colleague@techomato.com'
    const { unmount } = renderMail('/mail/inbox/61')
    expect((await screen.findByTitle('Message body')).getAttribute('srcdoc')).toContain('img-src data: https: http:')
    expect(screen.queryByRole('button', { name: 'Display images below' })).not.toBeInTheDocument()
    unmount()
    renderMail('/mail/spam/61')
    expect((await screen.findByTitle('Message body')).getAttribute('srcdoc')).toContain('img-src data:">')
  })

  it('opens the raw source in a new tab', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    renderMail('/mail/inbox/61')
    await userEvent.click(await screen.findByRole('button', { name: 'Show original' }))
    expect(open).toHaveBeenCalledWith(expect.stringContaining('/mail/messages/61/source?folder=INBOX'), '_blank', 'noopener')
  })

  it('lists attachments as downloads from the API', async () => {
    renderMail('/mail/inbox/61')
    const link = await screen.findByRole('link', { name: /report\.pdf/ })
    expect(link).toHaveAttribute('href', '/api/v1/mail/messages/61/attachments/0?folder=INBOX')
    expect(link).toHaveAttribute('download', 'report.pdf')
    expect(screen.getByText('2 KB')).toBeInTheDocument()
  })
})

it('forgets all cached mail when the session ends', async () => {
  const { store } = renderMail('/mail/inbox')
  await screen.findByText('Subject 61')
  expect(Object.keys(store.getState()[mailApi.reducerPath].queries).length).toBeGreaterThan(0)
  store.dispatch(sessionExpired())
  await waitFor(() => expect(Object.keys(store.getState()[mailApi.reducerPath].queries)).toHaveLength(0))
})

it('keeps the list beside the open message in the split view', async () => {
  renderAt(
    <Routes>
      <Route path=":folder" element={<MailView />}>
        <Route path=":uid" element={<MessagePage />} />
      </Route>
    </Routes>,
    { path: '/mail/inbox/61', route: '/mail/*', state: { auth: { status: 'authenticated', user: readyUser } } },
  )
  expect(await screen.findByRole('heading', { name: /Rich mail/ })).toBeInTheDocument()
  const rows = within(await screen.findByRole('list', { name: 'Inbox conversations' })).getAllByRole('listitem')
  expect(rows[0]).toHaveAttribute('aria-current', 'true')
  expect(rows[1]).not.toHaveAttribute('aria-current')
})
