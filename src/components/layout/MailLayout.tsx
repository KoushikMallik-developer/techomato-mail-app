import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { LabelDialog } from '@/components/mail/LabelDialog'
import { openCompose } from '@/features/compose/composeSlice'
import { signatureHtml } from '@/features/compose/quote'
import { useNewMailSound } from '@/features/mail/newMailSound'
import { useRealtime } from '@/features/mail/useRealtime'
import { showToast } from '@/features/ui/toastSlice'
import { useApplyTheme } from '@/hooks/useApplyTheme'
import { AppRail } from './AppRail'
import { QuickSettings } from './QuickSettings'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

const isMobile = () => window.matchMedia?.('(max-width: 767px)').matches ?? false

/** App shell: ink top bar, folder rail (collapsible on desktop, drawer on mobile), framed work surface. */
export default function MailLayout() {
  const user = useAppSelector((s) => s.auth.user)!
  const dispatch = useAppDispatch()
  const [expanded, setExpanded] = useState(true)
  const [drawer, setDrawer] = useState(false)
  const [quick, setQuick] = useState(false)
  const [newLabel, setNewLabel] = useState(false)
  const navigate = useNavigate()
  useApplyTheme(user.profile.theme)

  const mailboxReady = user.mailbox_status === 'ready'
  useRealtime(mailboxReady)
  useNewMailSound(mailboxReady)
  const whenReady = (fn: () => void) => () =>
    mailboxReady ? fn() : dispatch(showToast(`Your mailbox ${user.email} is still being set up.`))
  const compose = whenReady(() => dispatch(openCompose({ html: signatureHtml(user.profile.signature_html) })))
  const createLabel = whenReady(() => setNewLabel(true))
  const search = (q: string) => {
    if (q.trim()) whenReady(() => navigate(`/mail/search/${encodeURIComponent(q.trim())}`))()
  }

  return (
    <div className="flex h-full flex-col bg-bg">
      <a
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
        className="sr-only rounded-lg bg-primary font-semibold text-on-primary focus:not-sr-only focus:px-4 focus:py-2 focus:fixed focus:left-2 focus:top-2 focus:z-50"
      >
        Skip to content
      </a>
      <TopBar
        menuExpanded={isMobile() ? drawer : expanded}
        onMenu={() => (isMobile() ? setDrawer((d) => !d) : setExpanded((e) => !e))}
        onQuickSettings={() => setQuick((q) => !q)}
        onSearch={search}
      />
      <div className="flex min-h-0 flex-1">
        <div className="hidden md:flex">
          <AppRail />
          <Sidebar expanded={expanded} onCompose={compose} onCreateLabel={createLabel} />
        </div>
        {drawer && (
          <div className="fixed inset-0 z-30 md:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-scrim" onClick={() => setDrawer(false)} />
            <div className="absolute inset-y-0 left-0 rounded-r-xl bg-bg shadow-drawer animate-drawer">
              <Sidebar expanded onCompose={compose} onCreateLabel={createLabel} onNavigate={() => setDrawer(false)} />
            </div>
          </div>
        )}
        <main id="content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col overflow-hidden bg-surface md:my-2 md:mr-2 md:rounded-xl md:border md:border-divider md:shadow-pane">
          <Outlet />
        </main>
        <QuickSettings open={quick} onClose={() => setQuick(false)} />
      </div>
      <button
        type="button"
        onClick={compose}
        aria-label="Compose"
        className="fixed bottom-5 right-4 z-20 inline-flex size-14 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-float active:scale-95 md:hidden"
      >
        <Pencil className="size-6" aria-hidden />
      </button>
      <LabelDialog open={newLabel} onClose={() => setNewLabel(false)} />
    </div>
  )
}
