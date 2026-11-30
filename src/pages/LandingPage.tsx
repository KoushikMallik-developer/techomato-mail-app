import { Lock, Mail, ShieldCheck, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'

const FEATURES = [
  { icon: ShieldCheck, title: 'Private by design', body: 'Your mail stays on Techomato servers. No ads, no message scanning for marketing.' },
  { icon: Lock, title: 'Secure sign-in', body: 'Modern password hashing, device management and alerts when your password changes.' },
  { icon: Zap, title: 'Fast everywhere', body: 'A clean, responsive inbox that works the same on your phone and your desktop.' },
]

/** A static, illustrative inbox — not real data. */
function InboxPreview() {
  const rows = [
    { from: 'Techomato Team', subject: 'Welcome to TMail', snippet: 'Your new address is ready to use…', unread: true },
    { from: 'Priya Sharma', subject: 'Project kickoff notes', snippet: 'Sharing the agenda for Monday…', unread: true },
    { from: 'Billing', subject: 'Your invoice for November', snippet: 'Thanks for your payment…', unread: false },
    { from: 'Arjun Das', subject: 'Re: Weekend plans', snippet: 'Sounds great, see you there!', unread: false },
  ]
  return (
    <div aria-hidden className="overflow-hidden rounded-3xl border border-divider bg-surface shadow-[0_24px_64px_-24px_rgba(11,87,208,0.35)]">
      <div className="flex items-center gap-3 bg-bg px-4 py-3">
        <Logo />
        <div className="ml-4 h-9 flex-1 rounded-full bg-surface-2" />
      </div>
      <div className="flex bg-bg">
        <div className="hidden w-40 space-y-1 py-2 pr-2 sm:block">
          <div className="ml-2 mb-3 h-12 w-28 rounded-2xl bg-compose" />
          {['Inbox', 'Starred', 'Sent', 'Drafts'].map((f, i) => (
            <div key={f} className={`rounded-r-full py-1.5 pl-6 text-xs ${i === 0 ? 'bg-primary-container font-bold' : 'text-fg-muted'}`}>
              {f}
            </div>
          ))}
        </div>
        <div className="mb-3 mr-3 flex-1 overflow-hidden rounded-2xl bg-surface max-sm:ml-3">
          {rows.map((r) => (
            <div key={r.subject} className={`flex items-center gap-3 border-b border-divider px-4 py-2.5 text-xs ${r.unread ? 'font-bold text-fg' : 'bg-surface-3 text-fg-muted'}`}>
              <span className="w-28 shrink-0 truncate">{r.from}</span>
              <span className="min-w-0 truncate">
                {r.subject} <span className="font-normal text-fg-subtle">— {r.snippet}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-full bg-surface">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <Link to="/login" className="inline-flex h-10 items-center rounded-full px-4 text-sm font-medium text-primary hover:bg-primary/10">
            Sign in
          </Link>
          <Link to="/signup" className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-medium text-on-primary hover:bg-primary-hover">
            Create an account
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:pt-20">
          <div>
            <h1 className="text-4xl leading-tight font-normal tracking-tight text-fg sm:text-[56px] sm:leading-[64px]">
              Email that's yours, <span className="text-primary">from Techomato.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-fg-muted">
              Get a free <b className="font-medium text-fg">@techomato.com</b> address with a clean, familiar inbox — hosted on our own mail servers.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/signup" className="inline-flex h-12 items-center rounded-full bg-primary px-7 text-base font-medium text-on-primary hover:bg-primary-hover">
                Create an account
              </Link>
              <Link to="/login" className="inline-flex h-12 items-center gap-2 rounded-full border border-outline px-7 text-base font-medium text-primary hover:bg-primary/10">
                <Mail className="size-5" aria-hidden /> Sign in
              </Link>
            </div>
          </div>
          <InboxPreview />
        </section>

        <section className="bg-bg">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div key={title}>
                <Icon className="size-8 text-primary" aria-hidden />
                <h2 className="mt-4 text-xl text-fg">{title}</h2>
                <p className="mt-2 text-fg-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-fg-muted sm:px-6">
        <span>© {new Date().getFullYear()} Techomato</span>
        <nav className="flex gap-6">
          <Link to="/privacy" className="hover:underline">Privacy</Link>
          <Link to="/terms" className="hover:underline">Terms</Link>
        </nav>
      </footer>
    </div>
  )
}
