import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'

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
      ['How we use it', 'To run TMail, keep your account secure and prevent abuse. We do not sell your data or read your mail for advertising.'],
      ['Retention', 'Deleted accounts are disabled immediately; mailbox data is removed after the retention period.'],
      ['Contact', 'Questions about your data: privacy@techomato.com.'],
    ],
  },
}

export default function LegalPage({ doc }: { doc: keyof typeof DOCS }) {
  const { title, sections } = DOCS[doc]
  return (
    <div className="min-h-full bg-surface">
      <header className="mx-auto flex h-16 max-w-3xl items-center px-4 sm:px-6">
        <Link to="/" aria-label="TMail home">
          <Logo />
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
        <h1 className="mt-6 text-4xl text-fg">{title}</h1>
        <p className="mt-2 text-sm text-fg-muted">Draft — subject to change before launch.</p>
        {sections.map(([h, p]) => (
          <section key={h} className="mt-8">
            <h2 className="text-xl text-fg">{h}</h2>
            <p className="mt-2 text-base text-fg-muted">{p}</p>
          </section>
        ))}
      </main>
    </div>
  )
}
