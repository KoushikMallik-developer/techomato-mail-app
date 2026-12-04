import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosResponse } from 'axios'
import { Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { ComposeDock } from '@/components/compose/ComposeDock'
import { Toaster } from '@/components/ui/Toaster'
import { authApi } from '@/features/auth/authApi'
import { openCompose } from '@/features/compose/composeSlice'
import { api } from '@/lib/api'
import { ContactsTab } from '@/pages/settings/ContactsTab'
import { renderAt, testUser } from '@/test/render'

afterEach(() => vi.restoreAllMocks())

const signedIn = { auth: { status: 'authenticated' as const, user: { ...testUser, mailbox_status: 'ready' as const } } }
const failure = (status: number) => new AxiosError('failed', undefined, undefined, undefined, { status, data: {} } as AxiosResponse)

describe('closing a message that cannot be saved', () => {
  it('keeps it open, does not claim it was saved, and warns before the page is left', async () => {
    vi.spyOn(api, 'post').mockRejectedValue(failure(500))
    vi.spyOn(api, 'request').mockResolvedValue({ data: {} })
    vi.spyOn(api, 'get').mockResolvedValue({ data: {} })
    const { store } = renderAt(<><ComposeDock /><Toaster /></>, { state: signedIn })
    store.dispatch(openCompose({ subject: 'Notes' }))
    const box = await screen.findByRole('region', { name: 'Notes' })
    await userEvent.type(within(box).getByRole('textbox', { name: 'Subject' }), '!')

    const leave = new Event('beforeunload', { cancelable: true })
    window.dispatchEvent(leave)
    expect(leave.defaultPrevented).toBe(true)

    await userEvent.click(within(box).getByRole('button', { name: 'Save & close' }))
    expect(await screen.findByText(/this message is still open/)).toBeInTheDocument()
    expect(screen.queryByText('Draft saved.')).not.toBeInTheDocument()
    expect(store.getState().compose).toHaveLength(1)
  })
})

describe('server trouble', () => {
  it('is not treated as being signed out', async () => {
    const session = vi.spyOn(authApi, 'session').mockRejectedValue(failure(500))
    renderAt(<App />, { path: '/mail/inbox', route: '*' })
    expect(await screen.findByRole('heading', { name: "Can't reach Techomato Email" })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(session).toHaveBeenCalledTimes(2)
  })

  it('does not look like an empty contact list', async () => {
    vi.spyOn(api, 'request').mockRejectedValue(failure(500))
    renderAt(<Routes><Route path="/" element={<ContactsTab />} /></Routes>, { state: signedIn })
    expect(await screen.findByText("Couldn't load your contacts.")).toBeInTheDocument()
    expect(screen.queryByText(/No contacts yet/)).not.toBeInTheDocument()
  })
})

describe('a message being written', () => {
  it('keeps its text when minimised and opened again', async () => {
    vi.spyOn(api, 'request').mockResolvedValue({ data: {} })
    vi.spyOn(api, 'get').mockResolvedValue({ data: {} })
    const { store } = renderAt(<ComposeDock />, { state: signedIn })
    store.dispatch(openCompose({ subject: 'Notes' }))
    const box = await screen.findByRole('region', { name: 'Notes' })
    const body = within(box).getByRole('textbox', { name: 'Message Body' })
    body.innerHTML = 'first words'
    fireEvent.input(body)
    await userEvent.click(within(box).getByRole('button', { name: 'Minimize' }))
    await userEvent.click(screen.getByRole('button', { name: 'Expand' }))
    expect(screen.getByRole('textbox', { name: 'Message Body' })).toHaveTextContent('first words')
  })

  it('says it is sending, and warns before the page is left, until the server has it', async () => {
    vi.spyOn(api, 'request').mockResolvedValue({ data: {} })
    vi.spyOn(api, 'get').mockResolvedValue({ data: {} })
    let accept = () => {}
    vi.spyOn(api, 'post').mockReturnValue(new Promise((done) => (accept = () => done({ data: { id: '1' } }))))
    const { store } = renderAt(<><ComposeDock /><Toaster /></>, { state: signedIn })
    store.dispatch(openCompose({ subject: 'Notes', to: [{ name: '', email: 'a@example.org' }] }))
    const leaving = () => {
      const e = new Event('beforeunload', { cancelable: true })
      window.dispatchEvent(e)
      return e.defaultPrevented
    }
    await userEvent.click(await screen.findByRole('button', { name: 'Send' }))
    expect(await screen.findByText('Sending…')).toBeInTheDocument()
    expect(leaving()).toBe(true)
    accept()
    expect(await screen.findByText('Message sent.')).toBeInTheDocument()
    expect(screen.queryByText('Sending…')).not.toBeInTheDocument()
    expect(leaving()).toBe(false)
  })
})
