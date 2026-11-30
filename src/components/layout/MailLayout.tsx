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
import { QuickSettings } from './QuickSettings'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

const isMobile = () => window.matchMedia?.('(max-width: 767px)').matches ?? false

/** Gmail shell: top bar, folder rail (collapsible on desktop, drawer on mobile), rounded main surface. */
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
        <div className="hidden md:block">
          <Sidebar expanded={expanded} onCompose={compose} onCreateLabel={createLabel} />
        </div>
        {drawer && (
          <div className="fixed inset-0 z-30 md:hidden">
            <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
            <div className="absolute inset-y-0 left-0 rounded-r-2xl bg-bg pt-2 shadow-xl animate-[tmail-slide-up_.15s_ease-out]">
              <Sidebar expanded onCompose={compose} onCreateLabel={createLabel} onNavigate={() => setDrawer(false)} />
            </div>
          </div>
        )}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-surface md:mb-4 md:mr-4 md:rounded-2xl">
          <Outlet />
        </main>
        <QuickSettings open={quick} onClose={() => setQuick(false)} />
      </div>
      <ComposeDock />
      <LabelDialog open={newLabel} onClose={() => setNewLabel(false)} />
    </div>
  )
}
