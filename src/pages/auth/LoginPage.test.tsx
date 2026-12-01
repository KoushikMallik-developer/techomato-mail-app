import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { authApi } from '@/features/auth/authApi'
import { renderAt, testUser } from '@/test/render'
import LoginPage from './LoginPage'

vi.mock('@/features/auth/authApi', () => ({ authApi: { login: vi.fn() } }))

// Shaped like an Axios error (axios.isAxiosError only checks the flag).
const apiError = (status: number, code: string, message: string) =>
  Object.assign(new Error(message), { isAxiosError: true, response: { status, data: { error: { code, message } } } })
// No mockClear/mockReset between tests: Vitest 2.1 then reports the spy's earlier rejection as a test error.
describe('LoginPage', () => {

  it('asks for the identifier first and validates it', async () => {
    renderAt(<LoginPage />, { path: '/login' })
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('Enter an email or username')).toBeInTheDocument()
  })

  it('signs in through the two steps and lands in the inbox', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ user: testUser, csrf_token: 'csrf' })
    const { store } = renderAt(<LoginPage />, { path: '/login', routes: { '/mail/inbox': <p>INBOX</p> } })

    await userEvent.type(screen.getByLabelText('Email or username'), 'John.Doe')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'Welcome' })).toBeInTheDocument()
    expect(screen.getByText('john.doe@techomato.com')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Enter your password'), 'Correct-horse-42')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))

    expect(await screen.findByText('INBOX')).toBeInTheDocument()
    expect(authApi.login).toHaveBeenCalledWith('john.doe', 'Correct-horse-42')
    expect(store.getState().auth).toMatchObject({ status: 'authenticated', user: { email: 'john.doe@techomato.com' } })
  })

  it('shows a Gmail-style error for a wrong password', async () => {
    vi.mocked(authApi.login).mockImplementation(async () => {
      throw apiError(401, 'invalid_credentials', 'Wrong username or password.')
    })
    renderAt(<LoginPage />, { path: '/login' })
    await userEvent.type(screen.getByLabelText('Email or username'), 'john.doe')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.type(screen.getByLabelText('Enter your password'), 'nope')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText(/Wrong password\. Try again/)).toBeInTheDocument()
  })

  it('tells a not-yet-set-up account what to do', async () => {
    vi.mocked(authApi.login).mockImplementation(async () => {
      throw apiError(403, 'email_not_verified', 'Finish setting up your account from the link in your setup email.')
    })
    renderAt(<LoginPage />, { path: '/login' })
    await userEvent.type(screen.getByLabelText('Email or username'), 'john.doe')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    await userEvent.type(screen.getByLabelText('Enter your password'), 'Correct-horse-42')
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText(/Finish setting up your account/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Create account/ })).not.toBeInTheDocument()
  })
})
