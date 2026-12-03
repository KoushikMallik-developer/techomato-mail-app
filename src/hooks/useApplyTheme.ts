import { useEffect } from 'react'
import type { Theme } from '@/features/auth/types'

export const THEME_KEY = 'email.theme'

/** Puts the `dark` class on <html> and remembers the choice for the pre-paint script in index.html. */
export function useApplyTheme(theme: Theme | undefined) {
  useEffect(() => {
    if (!theme) return
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      /* storage blocked: theme still applies for this page view */
    }
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && !!media?.matches))
    apply()
    media?.addEventListener('change', apply)
    return () => media?.removeEventListener('change', apply)
  }, [theme])
}
