import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { LogoMark } from '@/components/ui/Logo'

interface Props {
  title: ReactNode
  subtitle?: ReactNode
  loading?: boolean
  children: ReactNode
}

/** Two-column Material 3 sign-in card (stacks on mobile), as on Google account pages. */
export function AuthCard({ title, subtitle, loading, children }: Props) {
  return (
    <div className="flex min-h-full flex-col items-center bg-auth-bg sm:justify-center sm:p-6">
      <main className="relative w-full max-w-[1040px] overflow-hidden bg-surface px-6 pb-8 pt-10 sm:rounded-[28px] sm:p-9">
        <div className="absolute inset-x-0 top-0 h-1 overflow-hidden" aria-hidden={!loading}>
          {loading && (
            <div role="progressbar" aria-label="Loading" className="h-full w-full origin-left animate-[tmail-indeterminate_1.2s_ease-in-out_infinite] bg-primary" />
          )}
        </div>
        <div className={`grid gap-8 md:grid-cols-2 md:gap-12 ${loading ? 'pointer-events-none opacity-60' : ''}`}>
          <div>
            <Link to="/" aria-label="TMail home">
              <LogoMark className="size-12" />
            </Link>
            <h1 className="mt-6 text-[32px] leading-10 font-normal text-fg sm:text-4xl sm:leading-[44px]">{title}</h1>
            {subtitle && <div className="mt-4 text-base text-fg">{subtitle}</div>}
          </div>
          <div className="md:pt-[72px]">{children}</div>
        </div>
      </main>
      <footer className="flex w-full max-w-[1040px] items-center justify-between px-6 py-4 text-xs text-fg-muted">
        <span>English (United States)</span>
        <nav className="flex gap-6">
          <a className="hover:underline" href="https://techomato.com" target="_blank" rel="noreferrer">Help</a>
          <Link className="hover:underline" to="/privacy">Privacy</Link>
          <Link className="hover:underline" to="/terms">Terms</Link>
        </nav>
      </footer>
    </div>
  )
}

/** Bottom action row: secondary on the left, primary on the right (Google layout). */
export function AuthActions({ children }: { children: ReactNode }) {
  return <div className="mt-10 flex flex-wrap items-center justify-end gap-2">{children}</div>
}
