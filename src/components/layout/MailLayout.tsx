import { Pencil } from 'lucide-react'
import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { ComposeDock } from '@/components/compose/ComposeDock'
import { LabelDialog } from '@/components/mail/LabelDialog'
import { openCompose } from '@/features/compose/composeSlice'
import { signatureHtml } from '@/features/compose/quote'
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
  const whenReady = (fn: () => void) => () =>
    mailboxReady ? fn() : dispatch(showToast(`Your mailbox ${user.email} is still being set up.`))
  const compose = whenReady(() => dispatch(openCompose({ html: signatureHtml(user.profile.signature_html) })))
  const createLabel = whenReady(() => setNewLabel(true))
  const search = (q: string) => {
    if (q.trim()) whenReady(() => navigate(`/mail/search/${encodeURIComponent(q.trim())}`))()
  }

  return (
    <div className="flex h-full flex-col bg-bg">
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
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
            <div className="absolute inset-y-0 left-0 rounded-r-xl bg-bg shadow-[8px_0_32px_-8px_rgba(0,0,0,.35)] animate-[tmail-drawer_.2s_cubic-bezier(.2,.9,.3,1)]">
              <Sidebar expanded onCompose={compose} onCreateLabel={createLabel} onNavigate={() => setDrawer(false)} />
            </div>
          </div>
        )}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-surface md:my-2 md:mr-2 md:rounded-xl md:border md:border-divider md:shadow-[0_1px_3px_rgba(28,34,41,.06)]">
          <Outlet />
        </main>
        <QuickSettings open={quick} onClose={() => setQuick(false)} />
      </div>
      <button
        type="button"
        onClick={compose}
        aria-label="Compose"
        className="fixed bottom-5 right-4 z-20 inline-flex size-14 items-center justify-center rounded-2xl bg-compose text-on-primary shadow-[0_6px_20px_-4px_rgba(0,0,0,.4)] active:scale-95 md:hidden"
      >
        <Pencil className="size-6" aria-hidden />
      </button>
      <ComposeDock />
      <LabelDialog open={newLabel} onClose={() => setNewLabel(false)} />
    </div>
  )
}
