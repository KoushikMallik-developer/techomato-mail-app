import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ComposeDock } from '@/components/compose/ComposeDock'
import { parseAddresses } from '@/components/compose/RecipientInput'
import { Toaster } from '@/components/ui/Toaster'
import type { MessageDetail } from '@/features/mail/mailApi'
import { socketUrl } from '@/features/mail/useRealtime'
import { api } from '@/lib/api'
import { renderAt, testUser } from '@/test/render'
import { openCompose } from './composeSlice'
import { draftInit, replyInit, safeQuote } from './quote'

const me = 'john.doe@techomato.com'
const original: MessageDetail = {
  uid: 7, folder: 'INBOX', subject: 'Plans', date: '2026-11-30T10:00:00+00:00', size: 1, snippet: '', seen: true, flagged: false,
  answered: false, has_attachments: true, message_id: '<m7@example.org>', references: '<m1@example.org>', has_remote_content: false,
  from: [{ name: 'Ann', email: 'ann@example.org' }],
  reply_to: [],
  to: [{ name: 'John', email: me }, { name: 'Bob', email: 'bob@example.org' }],
  cc: [{ name: '', email: 'carol@example.org' }, { name: '', email: 'ANN@example.org' }],
  bcc: [],
  html: '<p>Hi</p><script>alert(1)</script><img src="https://tracker.example/p.gif"><img src="data:image/png;base64,AA" onerror="x()">',
  attachments: [{ index: 0, filename: 'plan.pdf', content_type: 'application/pdf', size: 10 }],
}

describe('address parsing', () => {
  it('splits pasted lists and keeps what it cannot parse', () => {
    expect(parseAddresses('Ann <ann@x.org>, bob@y.org; "Lee" <c@z.org>\nnot-an-address')).toEqual({
      parsed: [{ name: 'Ann', email: 'ann@x.org' }, { name: '', email: 'bob@y.org' }, { name: 'Lee', email: 'c@z.org' }],
      rest: 'not-an-address',
    })
  })
})

describe('reply and forward rules', () => {
  it('reply goes to the sender (or Reply-To) and threads', () => {
    const r = replyInit(original, 'reply', me, 'UTC', null)
    expect(r.to).toEqual([{ name: 'Ann', email: 'ann@example.org' }])
    expect(r.cc).toEqual([])
    expect(r.subject).toBe('Re: Plans')
    expect(r.inReplyTo).toBe('<m7@example.org>')
    expect(r.references).toBe('<m1@example.org>')
    expect(r.replyRef).toEqual({ folder: 'INBOX', uid: 7 })
    const viaReplyTo = replyInit({ ...original, reply_to: [{ name: '', email: 'list@example.org' }] }, 'reply', me, 'UTC', null)
    expect(viaReplyTo.to).toEqual([{ name: '', email: 'list@example.org' }])
  })

  it('reply all leaves me out and never lists anyone twice', () => {
    const r = replyInit(original, 'replyAll', me, 'UTC', null)
    expect(r.to!.map((a) => a.email)).toEqual(['ann@example.org', 'bob@example.org'])
    expect(r.cc!.map((a) => a.email)).toEqual(['carol@example.org']) // ANN@ is already in To
  })

  it('replying to my own sent mail goes to its recipients', () => {
    const sent = { ...original, from: [{ name: 'John', email: me }], to: [{ name: 'Zed', email: 'zed@example.org' }] }
    expect(replyInit(sent, 'reply', me, 'UTC', null).to).toEqual([{ name: 'Zed', email: 'zed@example.org' }])
  })

  it('forward keeps attachments, does not thread, and adds the signature', () => {
    const f = replyInit({ ...original, subject: 'FWD: Plans' }, 'forward', me, 'UTC', '<b>John</b>')
    expect(f.subject).toBe('FWD: Plans')
    expect(f.to).toBeUndefined()
    expect(f.inReplyTo).toBeUndefined()
    expect(f.attachments).toEqual([expect.objectContaining({ filename: 'plan.pdf', status: 'done', ref: { folder: 'INBOX', uid: 7, index: 0 } })])
    expect(f.html).toContain('---------- Forwarded message ---------')
    expect(f.html).toContain('<div class="email-signature">-- <br><b>John</b></div>')
  })

  it('quoted mail cannot run code or load trackers in the editor', () => {
    const q = safeQuote(original.html)
    expect(q).toContain('<p>Hi</p>')
    expect(q).not.toMatch(/script|tracker\.example|onerror/)
    expect(q).toContain('src="data:image/png;base64,AA"')
  })

  it('keeps web images when forwarding mail whose images are showing, and in my own drafts', () => {
    const img = 'src="https://tracker.example/p.gif"'
    expect(replyInit(original, 'forward', me, 'UTC', null).html).not.toContain(img)
    const f = replyInit(original, 'forward', me, 'UTC', null, true)
    expect(f.html).toContain(img)
    expect(f.html).not.toMatch(/script|onerror/)
    expect(draftInit({ ...original, folder: 'Drafts' }).html).toContain(img)
  })

  it('reopened drafts point their attachments at the draft itself', () => {
    const d = draftInit({ ...original, folder: 'Drafts', bcc: [{ name: '', email: 'boss@example.org' }] })
    expect(d.draftRef).toEqual({ folder: 'Drafts', uid: 7 })
    expect(d.bcc).toEqual([{ name: '', email: 'boss@example.org' }])
    expect(d.attachments![0].ref).toEqual({ folder: 'Drafts', uid: 7, index: 0 })
  })
})

describe('realtime', () => {
  it('derives the socket URL from the API base', () => {
    expect(socketUrl('/api/v1', 'https://mail.techomato.com/mail/inbox')).toBe('wss://mail.techomato.com/api/v1/ws')
    expect(socketUrl('http://localhost:8000/api/v1/', 'http://localhost:5173/')).toBe('ws://localhost:8000/api/v1/ws')
  })
})

describe('composer', () => {
  let post: ReturnType<typeof vi.fn>
  beforeEach(() => {
    vi.spyOn(api, 'request').mockImplementation((async (cfg: { url: string }) => {
      if (cfg.url === '/contacts') return { data: [{ id: 'c1', email: 'zoe@example.org', name: 'Zoe Quinn', times_used: 3 }] }
      if (cfg.url === '/mail/limits') return { data: { sent_today: 0, daily_limit: 300, undo_seconds: 5, max_message_size_mb: 25, max_recipients: 50 } }
      throw new Error(`unexpected ${cfg.url}`)
    }) as never)
    post = vi.fn(async (url: string) => {
      if (url === '/mail/send') return { data: { id: 'o1', status: 'queued' } }
      if (url === '/mail/outbox/o1/cancel') return { data: { id: 'o1', status: 'cancelled' } }
      if (url === '/mail/drafts') return { data: { folder: 'Drafts', uid: 99 } }
      throw new Error(`unexpected ${url}`)
    })
    vi.spyOn(api, 'post').mockImplementation(post as never)
  })
  afterEach(() => vi.restoreAllMocks())

  const renderComposer = () => {
    const view = renderAt(
      <>
        <ComposeDock />
        <Toaster />
      </>,
      { path: '/mail/inbox', state: { auth: { status: 'authenticated', user: { ...testUser, mailbox_status: 'ready' } } } },
    )
    return view
  }

  it('sends with recipients from suggestions, then undo reopens the message', async () => {
    const { store } = renderComposer()
    store.dispatch(openCompose({ html: '' }))
    const window = await screen.findByRole('region', { name: 'New Message' })
    await userEvent.type(within(window).getByRole('combobox', { name: 'To' }), 'zo')
    await userEvent.click(await screen.findByRole('option', { name: /Zoe Quinn/ }))
    expect(within(window).getByRole('list', { name: 'To recipients' })).toHaveTextContent('Zoe Quinn')
    await userEvent.type(within(window).getByRole('textbox', { name: 'Subject' }), 'Lunch?')
    const body = within(window).getByRole('textbox', { name: 'Message Body' })
    body.innerHTML = '<p>Noon works</p>'
    fireEvent.input(body)

    await userEvent.click(within(window).getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/mail/send', expect.anything()))
    const sent = post.mock.calls.find((c) => c[0] === '/mail/send')![1] as unknown as Record<string, unknown>
    expect(sent).toMatchObject({ to: [{ name: 'Zoe Quinn', email: 'zoe@example.org' }], subject: 'Lunch?', html: '<p>Noon works</p>' })
    expect(sent).not.toHaveProperty('from')
    expect(screen.queryByRole('region', { name: 'Lunch?' })).not.toBeInTheDocument()

    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/mail/outbox/o1/cancel'))
    expect(await screen.findByRole('region', { name: 'Lunch?' })).toBeInTheDocument()
    expect(await screen.findByText('Sending undone.')).toBeInTheDocument()
  })

  it('refuses malformed addresses before sending', async () => {
    const { store } = renderComposer()
    store.dispatch(openCompose({ to: [{ name: '', email: 'not-an-address' }] }))
    await userEvent.click(within(await screen.findByRole('region', { name: 'New Message' })).getByRole('button', { name: 'Send' }))
    expect(await screen.findByText(/“not-an-address” was not recognized/)).toBeInTheDocument()
    expect(post).not.toHaveBeenCalledWith('/mail/send', expect.anything())
  })

  it('saves a draft when closed', async () => {
    const { store } = renderComposer()
    store.dispatch(openCompose({ to: [{ name: '', email: 'amy@example.org' }], subject: 'Notes' }))
    const window = await screen.findByRole('region', { name: 'Notes' })
    await userEvent.type(within(window).getByRole('textbox', { name: 'Subject' }), '!')
    await userEvent.click(within(window).getByRole('button', { name: 'Save & close' }))
    await waitFor(() => expect(post).toHaveBeenCalledWith('/mail/drafts', expect.objectContaining({ subject: 'Notes!', to: [{ name: '', email: 'amy@example.org' }] })))
    await waitFor(() => expect(store.getState().compose).toHaveLength(0))
  })
})
