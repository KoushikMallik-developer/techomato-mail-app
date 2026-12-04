import { ArrowRight, Check, KeyRound, Lock, MailCheck, Paperclip, Radio, Search, ServerCog, ShieldCheck, Undo2, UserPlus, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { HeroArt } from '@/components/marketing/HeroArt'
import { ProductPreview } from '@/components/marketing/ProductPreview'
import { Logo } from '@/components/ui/Logo'

const DOMAIN = import.meta.env.VITE_MAIL_DOMAIN || 'techomato.com'
const primaryCta = 'inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-md font-semibold text-on-primary shadow-cta hover:bg-primary-hover'

/** Small working-looking demos beside each feature: the product shown doing the job. */
function SearchDemo() {
  return (
    <div aria-hidden className="rounded-xl border border-divider bg-surface p-4 shadow-card">
      <div className="flex min-h-10 flex-wrap items-center gap-2 rounded-lg border border-divider px-3 py-2 text-sm">
        <Search className="size-4 text-fg-muted" />
        <span className="rounded bg-primary-container px-1.5 font-medium">from:priya</span>
        <span className="rounded bg-primary-container px-1.5 font-medium">has:attachment</span>
        <span className="rounded bg-primary-container px-1.5 font-medium">after:2026/11/01</span>
      </div>
      <div className="mt-3 space-y-2 text-sm">
        {['Project kickoff notes', 'Timeline v2', 'Venue options'].map((s, i) => (
          <div key={s} className="flex items-center gap-3 rounded-lg px-2 py-1.5 odd:bg-surface-3">
            <Paperclip className="size-3.5 text-fg-subtle" />
            <span className="flex-1 font-medium">{s}</span>
            <span className="text-xs text-fg-muted">Nov {18 - i * 4}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function UndoDemo() {
  return (
    <div aria-hidden className="relative rounded-xl border border-divider bg-surface-3 p-6">
      <div className="rounded-lg border border-divider bg-surface p-4 text-sm shadow-card">
        <p className="text-fg-muted">
          To: <span className="text-fg">arjun@{DOMAIN}</span>
        </p>
        <p className="mt-1 font-semibold">Re: Sprint review</p>
        <p className="mt-2 text-fg-muted">Notes attached, see you at 4.</p>
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-lg bg-snackbar py-2 pl-4 pr-2 text-sm text-surface shadow-lg">
        <span className="flex-1">Message sent.</span>
        <span className="rounded-md px-2 py-1 font-semibold text-primary-inverse">Undo</span>
        <X className="size-4 opacity-70" />
      </div>
    </div>
  )
}

function LiveDemo() {
  return (
    <div aria-hidden className="rounded-xl border border-divider bg-surface p-2 shadow-card">
      {[
        { from: 'Rahul Verma', s: 'Lunch Thursday?', t: 'now', fresh: true },
        { from: 'Ananya Rao', s: 'Quarterly numbers', t: '9:12 AM' },
        { from: 'Kabir Singh', s: 'Re: Contract renewal', t: '8:40 AM' },
      ].map((r) => (
        <div key={r.s} className={`relative flex items-center gap-3 rounded-lg py-2.5 pl-5 pr-3 text-sm ${r.fresh ? 'bg-primary-container' : ''}`}>
          {r.fresh && <span className="absolute left-2 size-1.5 rounded-full bg-primary" />}
          <span className={`w-28 truncate ${r.fresh ? 'font-bold' : ''}`}>{r.from}</span>
          <span className={`flex-1 truncate ${r.fresh ? 'font-bold' : 'text-fg-muted'}`}>{r.s}</span>
          <span className={`text-xs ${r.fresh ? 'font-bold text-primary-hover' : 'text-fg-muted'}`}>{r.t}</span>
        </div>
      ))}
    </div>
  )
}

const STORIES = [
  {
    icon: Search,
    title: 'Find any thread in seconds',
    body: 'Search every folder with the operators you already know: from:, to:, subject:, has:attachment, is:unread, in:sent, before: and after:. Or fill in the advanced search form.',
    demo: <SearchDemo />,
  },
  {
    icon: Undo2,
    title: 'Sent it too soon? Undo it.',
    body: 'Every message waits a few seconds before it leaves, so a missing attachment or the wrong recipient is one click to fix. Drafts save themselves while you write.',
    demo: <UndoDemo />,
  },
  {
    icon: Radio,
    title: 'New mail appears as it arrives',
    body: 'Techomato Email keeps a live connection to your mailbox, so new mail shows up without refreshing, even when the same mailbox is open in Thunderbird or on your phone.',
    demo: <LiveDemo />,
  },
]

const STEPS = [
  { icon: UserPlus, title: 'Your admin creates your account', body: `With your name, your @${DOMAIN} address and your personal email.` },
  { icon: MailCheck, title: 'Check your personal email', body: '"Your Techomato Email account is ready" arrives with a setup link. It works once, for 24 hours.' },
  { icon: Lock, title: 'Verify and choose a password', body: 'Pick a strong password. Your mailbox is created, and you sign in to Techomato Email.' },
]

const MORE = [
  'Reading pane beside your list on wide screens',
  'Labels, stars and a "Move to" menu',
  'Attachments up to 25 MB, with drag and drop',
  'Signatures, rich text and Cc/Bcc',
  'Light and dark themes, three list densities',
  'Contacts remembered from the mail you send',
  'Sign-in activity and device sign-out',
  'Works with Thunderbird and phone mail apps too',
]

export default function LandingPage() {
  return (
    <div className="min-h-full bg-surface">
      <div className="relative isolate bg-shell text-on-shell">
        {/* Banner backdrop: two tomato glows over a faint dot grid that fades out before the product preview. */}
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[760px] overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.09)_1px,transparent_1px)] bg-size-[22px_22px] [mask-image:linear-gradient(black_40%,transparent)]" />
          <div className="absolute -right-40 -top-56 size-[720px] rounded-full bg-[radial-gradient(closest-side,rgb(201_61_36/0.45),transparent)]" />
          <div className="absolute -left-72 top-40 size-[640px] rounded-full bg-[radial-gradient(closest-side,rgb(201_61_36/0.2),transparent)]" />
        </div>
        <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo tone="shell" />
          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
            <a href="#access" className="hidden h-9 items-center rounded-lg px-3 text-sm text-on-shell-muted hover:text-on-shell sm:inline-flex pointer-coarse:h-11">
              Getting access
            </a>
            <Link to="/login" className="inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover pointer-coarse:h-11">
              Sign in
            </Link>
          </nav>
        </header>

        <section aria-label="Introduction" className="mx-auto max-w-6xl px-4 pb-0 pt-10 text-center sm:px-6 sm:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:text-left">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-on-shell/15 bg-shell-field px-3 py-1 text-sm text-on-shell-muted">
                <ShieldCheck className="size-4 text-primary-inverse" aria-hidden /> For Techomato employees only
              </p>
              <h1 className="mx-auto mt-6 max-w-2xl text-balance text-[clamp(2rem,11vw,2.5rem)] font-bold leading-[1.05] tracking-[-0.035em] sm:text-[60px] lg:mx-0">
                Your{' '}
                <span className="bg-linear-to-r from-[#ffb4a1] via-[#ff8a70] to-[#ec6a50] bg-clip-text text-transparent">@{DOMAIN}</span>{' '}
                inbox, built for the workday
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-lg text-on-shell-muted lg:mx-0">
                Techomato Email is Techomato's own webmail: a reading pane, real search, labels and undo send, running on Techomato's mail servers.
                Accounts are created by your admin.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3 lg:justify-start">
                <Link to="/login" className={primaryCta}>
                  Sign in to Techomato Email <ArrowRight className="size-4" aria-hidden />
                </Link>
                <a href="#access" className="inline-flex h-11 items-center gap-2 rounded-lg bg-shell-field px-5 text-md font-semibold text-on-shell hover:bg-shell-field-hover">
                  How do I get an account?
                </a>
              </div>
            </div>
            <HeroArt />
          </div>
          <div className="relative mx-auto mt-14 max-w-5xl px-1 text-left sm:px-6">
            <div className="-mb-24 sm:-mb-40">
              <ProductPreview />
            </div>
          </div>
        </section>
      </div>

      <main className="pt-36 sm:pt-52">
        <section id="access" className="mx-auto max-w-6xl scroll-mt-8 px-4 pb-20 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-balance text-title font-semibold leading-tight tracking-[-0.02em] text-fg sm:text-display">Getting access</h2>
            <p className="mt-3 text-fg-muted">There's no public sign-up. Every account is set up for a Techomato employee by an admin.</p>
          </div>
          <ol className="mt-10 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, body }, i) => (
              <li key={title} className="relative rounded-2xl border border-divider bg-surface p-6">
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary-container text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-fg-subtle" aria-hidden>
                    0{i + 1}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-fg">{title}</h3>
                <p className="mt-2 text-md leading-relaxed text-fg-muted">{body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="flex gap-4 rounded-2xl bg-surface-3 p-6">
              <KeyRound className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div>
                <h3 className="font-semibold text-fg">Already have a Techomato mailbox?</h3>
                <p className="mt-1 text-md text-fg-muted">
                  Sign in with your @{DOMAIN} address and its current mailbox password. Your folders and mail are already there.
                </p>
                <Link to="/login" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                  Sign in <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </div>
            <div className="flex gap-4 rounded-2xl bg-surface-3 p-6">
              <ServerCog className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div>
                <h3 className="font-semibold text-fg">Joining the team?</h3>
                <p className="mt-1 text-md text-fg-muted">
                  Ask your manager or IT admin to create your account. Your setup link goes to the personal email you give them.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-divider">
          <div className="mx-auto max-w-6xl space-y-20 px-4 py-20 sm:space-y-28 sm:px-6">
            {STORIES.map(({ icon: Icon, title, body, demo }, i) => (
              <div key={title} className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
                <div className={`min-w-0 ${i % 2 ? 'md:order-2' : ''}`}>
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary-container text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h2 className="mt-5 text-balance text-title font-semibold leading-tight tracking-[-0.02em] text-fg sm:text-display">{title}</h2>
                  <p className="mt-4 max-w-md text-base leading-relaxed text-fg-muted">{body}</p>
                </div>
                <div className="min-w-0">{demo}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-bg">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-[1fr_1.3fr] md:gap-16">
            <div>
              <h2 className="text-balance text-title font-semibold leading-tight tracking-[-0.02em] text-fg">Everything you expect from work mail</h2>
              <p className="mt-4 max-w-sm text-fg-muted">If you've used Gmail or Outlook on the web, you already know your way around.</p>
            </div>
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {MORE.map((m) => (
                <li key={m} className="flex items-start gap-3 text-md text-fg">
                  <Check className="mt-0.5 size-[18px] shrink-0 text-primary" aria-hidden />
                  {m}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="bg-shell text-on-shell">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-4 py-14 sm:px-6">
            <div>
              <h2 className="text-2xl font-semibold tracking-[-0.01em]">Ready to read your mail?</h2>
              <p className="mt-2 text-on-shell-muted">Sign in with your @{DOMAIN} address.</p>
            </div>
            <Link to="/login" className={primaryCta}>
              Sign in to Techomato Email <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-divider">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-sm text-fg-muted sm:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="hidden sm:inline">Secure email by Techomato</span>
          </div>
          <nav aria-label="Legal" className="flex gap-6">
            <Link to="/privacy" className="hover:text-fg hover:underline pointer-coarse:py-3">Privacy</Link>
            <Link to="/terms" className="hover:text-fg hover:underline pointer-coarse:py-3">Terms</Link>
            <a href="https://techomato.com" target="_blank" rel="noreferrer" className="hover:text-fg hover:underline pointer-coarse:py-3">Techomato</a>
          </nav>
          <span>© {new Date().getFullYear()} Techomato</span>
        </div>
      </footer>
    </div>
  )
}
