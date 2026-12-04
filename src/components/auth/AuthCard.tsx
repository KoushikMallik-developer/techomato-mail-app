import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'

interface Props {
  title: ReactNode
  subtitle?: ReactNode
  loading?: boolean
  children: ReactNode
}

const DOMAIN = import.meta.env.VITE_MAIL_DOMAIN || 'techomato.com'

/**
 * Sign-in surface: a split card on the ink shell. Brand panel on the left from 768px,
 * one centred column (logo, heading, form) on the right; full-bleed single column on phones.
 */
export function AuthCard({ title, subtitle, loading, children }: Props) {
  return (
    <div className="flex min-h-full flex-col bg-surface sm:items-center sm:justify-center sm:bg-shell sm:bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgb(201_61_36/.22),transparent)] sm:px-6 sm:py-10">
      <main
        className="relative grid w-full flex-1 bg-surface sm:max-w-[480px] sm:flex-none sm:overflow-hidden sm:rounded-[28px]
          sm:shadow-hero md:min-h-[580px] md:max-w-[1000px] md:grid-cols-2 dark:sm:border dark:sm:border-divider"
      >
        <div className="absolute inset-x-0 top-0 z-10 h-1 overflow-hidden" aria-hidden={!loading}>
          {loading && (
            <div role="progressbar" aria-label="Loading" className="h-full w-full origin-left animate-indeterminate bg-primary" />
          )}
        </div>

        {/* Brand panel; the banner art has its own ink background, so it stays ink in both themes. */}
        <aside className="relative hidden overflow-hidden bg-ink bg-[radial-gradient(rgb(255_255_255/.07)_1px,transparent_1px)] bg-[size:16px_16px] md:block">
          <img src="/brand/banner.svg" alt="" className="absolute inset-x-0 top-0 w-full" />
          <div className="absolute inset-x-10 bottom-12">
            <p className="text-balance text-[26px] font-semibold leading-tight tracking-[-0.01em] text-on-shell">
              Your <span className="text-[#ff9f87]" /* light tomato that reads on ink; no theme token stays this colour */>@{DOMAIN}</span> inbox, built for the workday
            </p>
            <p className="mt-2 text-sm text-on-shell-muted">Secure email by Techomato.</p>
          </div>
        </aside>

        <div
          className={`flex min-w-0 flex-col px-6 md:justify-center pb-10 pt-8 sm:px-12 sm:py-12 ${loading ? 'pointer-events-none opacity-60' : ''}`}
        >
          <Link to="/" aria-label="Techomato Email home" className="inline-block w-fit">
            <Logo />
          </Link>
          <h1 className="mt-8 text-balance text-display font-semibold leading-[1.15] tracking-[-0.02em] text-fg">{title}</h1>
          {subtitle && <div className="mt-2 text-base text-fg-muted">{subtitle}</div>}
          <div className="mt-8">{children}</div>
        </div>
      </main>
      <footer className="flex w-full items-center justify-between gap-4 px-6 py-5 text-xs text-fg-muted sm:max-w-[480px] sm:px-2 sm:text-on-shell-muted md:max-w-[1000px]">
        <span>© {new Date().getFullYear()} Techomato</span>
        <nav className="flex gap-1">
          <a className="rounded-md px-2 py-1 hover:underline pointer-coarse:py-3.5" href="https://techomato.com" target="_blank" rel="noreferrer">Help</a>
          <Link className="rounded-md px-2 py-1 hover:underline pointer-coarse:py-3.5" to="/privacy">Privacy</Link>
          <Link className="rounded-md px-2 py-1 hover:underline pointer-coarse:py-3.5" to="/terms">Terms</Link>
        </nav>
      </footer>
    </div>
  )
}

/** Bottom action row: secondary on the left, primary on the right. 40px targets. */
export function AuthActions({ children }: { children: ReactNode }) {
  return <div className="mt-8 flex flex-wrap items-center justify-end gap-2 [&>*]:h-10 [&>*]:px-5 pointer-coarse:[&>*]:h-11">{children}</div>
}
