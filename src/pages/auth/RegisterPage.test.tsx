import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { authApi } from '@/features/auth/authApi'
import { renderAt } from '@/test/render'
import RegisterPage from './RegisterPage'

vi.mock('@/features/auth/authApi', () => ({
  authApi: {
    availability: vi.fn(async (u: string) => ({ username: u, address: `${u}@techomato.com`, available: u !== 'taken.name', reason: u === 'taken.name' ? 'taken' : null })),
    registration: vi.fn(async () => ({ mode: 'open', invite_valid: null })),
    register: vi.fn(async () => ({ message: 'ok' })),
  },
}))

const registration = vi.mocked(authApi.registration)
const next = () => userEvent.click(screen.getByRole('button', { name: 'Next' }))

describe('RegisterPage', () => {
  it('walks through every step and submits the account', async () => {
    renderAt(<RegisterPage />, { path: '/signup' })

    await screen.findByRole('heading', { name: 'Create a TMail Account' })
    await next()
    expect(await screen.findAllByText('Enter your name')).toHaveLength(2) // still on step 1: subtitle + field error
    await userEvent.type(screen.getByLabelText('Full name'), 'Jane Roe')
    await next()

    expect(screen.getByRole('heading', { name: 'Basic information' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Recovery email'), 'jane@example.org')
    await next()

    expect(screen.getByRole('heading', { name: 'Choose your TMail address' })).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Username'), 'taken.name')
    expect(await screen.findByText('That username is taken. Try another.')).toBeInTheDocument()
    await next()
    expect(screen.getByRole('heading', { name: 'Choose your TMail address' })).toBeInTheDocument() // blocked
    await userEvent.clear(screen.getByLabelText('Username'))
    await userEvent.type(screen.getByLabelText('Username'), 'jane.roe')
    expect(await screen.findByText('Available')).toBeInTheDocument()
    await next()

    await userEvent.type(screen.getByLabelText('Password'), 'Correct-horse-42')
    await userEvent.type(screen.getByLabelText('Confirm'), 'Different-horse-42')
    await next()
    expect(await screen.findByText(/didn't match/)).toBeInTheDocument()
    await userEvent.clear(screen.getByLabelText('Confirm'))
    await userEvent.type(screen.getByLabelText('Confirm'), 'Correct-horse-42')
    await next()

    expect(screen.getByText('jane.roe@techomato.com')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('checkbox'))
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('heading', { name: 'Verify your email' })).toBeInTheDocument()
    expect(authApi.register).toHaveBeenCalledWith(expect.objectContaining({ username: 'jane.roe', recovery_email: 'jane@example.org', accept_terms: true }))
  })

  it('shows invite-only and invalid-invite screens instead of the form', async () => {
    registration.mockResolvedValueOnce({ mode: 'invite', invite_valid: null })
    renderAt(<RegisterPage />, { path: '/signup' })
    expect(await screen.findByRole('heading', { name: 'TMail is invite-only' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Full name')).not.toBeInTheDocument()
  })

  it('rejects a used invite link up front', async () => {
    registration.mockResolvedValueOnce({ mode: 'invite', invite_valid: false })
    renderAt(<RegisterPage />, { path: '/signup?invite=old' })
    expect(await screen.findByRole('heading', { name: "This invite can't be used" })).toBeInTheDocument()
    expect(registration).toHaveBeenLastCalledWith('old')
  })

  it('shows the closed screen', async () => {
    registration.mockResolvedValueOnce({ mode: 'closed', invite_valid: null })
    renderAt(<RegisterPage />, { path: '/signup' })
    expect(await screen.findByRole('heading', { name: 'Sign-up is closed' })).toBeInTheDocument()
  })

  it('sends the invite token with the sign-up', async () => {
    registration.mockResolvedValueOnce({ mode: 'invite', invite_valid: true })
    renderAt(<RegisterPage />, { path: '/signup?invite=tok123' })
    await userEvent.type(await screen.findByLabelText('Full name'), 'Jane Roe')
    await next()
    await userEvent.type(screen.getByLabelText('Recovery email'), 'jane@example.org')
    await next()
    await userEvent.type(screen.getByLabelText('Username'), 'jane.roe')
    expect(await screen.findByText('Available')).toBeInTheDocument()
    await next()
    await userEvent.type(screen.getByLabelText('Password'), 'Correct-horse-42')
    await userEvent.type(screen.getByLabelText('Confirm'), 'Correct-horse-42')
    await next()
    await userEvent.click(screen.getByRole('checkbox'))
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('heading', { name: 'Verify your email' })).toBeInTheDocument()
    expect(authApi.register).toHaveBeenLastCalledWith(expect.objectContaining({ invite_token: 'tok123' }))
  })
})
