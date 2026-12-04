import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from '@/App'
import { authApi } from '@/features/auth/authApi'
import { GeneralTab } from '@/pages/settings/GeneralTab'
import { renderAt, testUser } from '@/test/render'

afterEach(() => vi.restoreAllMocks())

const signedIn = (timezone: string) => ({ auth: { status: 'authenticated' as const, user: { ...testUser, profile: { ...testUser.profile, timezone } } } })

describe('time zone setting', () => {
  // "UTC" and "Asia/Kolkata" are valid zones the browser's own list can leave out.
  it.each(['UTC', 'Asia/Kolkata'])('shows the saved zone %s', (zone) => {
    renderAt(<GeneralTab />, { state: signedIn(zone) })
    expect(screen.getByRole('combobox', { name: 'Time zone' })).toHaveValue(zone)
  })
})

describe('unknown address', () => {
  it('says the page is not found and names the tab', async () => {
    vi.spyOn(authApi, 'session').mockRejectedValue({ code: 'unauthorized' })
    renderAt(<App />, { path: '/nope-page', route: '*' })
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(document.title).toBe('Page not found – Techomato Email')
  })
})
