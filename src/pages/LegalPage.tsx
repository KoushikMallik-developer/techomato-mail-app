import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

// DRAFT legal text — must be reviewed and replaced by Techomato before public launch.
const DOCS = {
  terms: {
    title: 'Terms of Service',
    sections: [
      ['Your account', 'You must give accurate information and keep your password secret. One person may hold a limited number of accounts.'],
      ['Acceptable use', 'Do not send spam, phishing, malware or unlawful content, and do not try to access other people\'s mail. Sending limits apply.'],
      ['Suspension', 'We may suspend accounts that break these terms or put the service or other users at risk.'],
      ['Changes', 'We may update these terms. Continued use after a change means you accept it.'],
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    sections: [
      ['What we store', 'Your profile, recovery email, sign-in history (IP address and device) and the email in your mailbox.'],
      ['How we use it', 'To run Techomato Email, keep your account secure and prevent abuse. We do not sell your data or read your mail for advertising.'],
      ['Retention', 'Deleted accounts are disabled immediately; mailbox data is removed after the retention period.'],
      ['Contact', 'Questions about your data: privacy@techomato.com.'],
    ],
  },
}

export default function LegalPage({ doc }: { doc: keyof typeof DOCS }) {
  const { title, sections } = DOCS[doc]
  useDocumentTitle(title)
  return (
    <div className="min-h-full bg-bg">
      <header className="bg-shell">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Techomato Email home">
            <Logo tone="shell" />
          </Link>
          <nav className="flex gap-1 text-sm">
            <Link to="/terms" className={`rounded-lg px-3 py-1.5 pointer-coarse:py-3 ${doc === 'terms' ? 'bg-shell-field font-semibold text-on-shell' : 'text-on-shell-muted hover:text-on-shell'}`}>Terms</Link>
            <Link to="/privacy" className={`rounded-lg px-3 py-1.5 pointer-coarse:py-3 ${doc === 'privacy' ? 'bg-shell-field font-semibold text-on-shell' : 'text-on-shell-muted hover:text-on-shell'}`}>Privacy</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <article className="rounded-xl border border-divider bg-surface px-6 py-8 sm:px-10">
          <h1 className="text-display font-semibold tracking-[-0.02em] text-fg">{title}</h1>
          <p className="mt-2 text-sm text-fg-muted">Draft — subject to change before launch.</p>
          {sections.map(([h, p]) => (
            <section key={h} className="mt-8 border-t border-divider pt-6">
              <h2 className="text-lg font-semibold text-fg">{h}</h2>
              <p className="mt-2 max-w-prose text-base leading-relaxed text-fg-muted">{p}</p>
            </section>
          ))}
        </article>
      </main>
    </div>
  )
}
