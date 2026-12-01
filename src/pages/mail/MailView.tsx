import { MailOpen } from 'lucide-react'
import { Suspense } from 'react'
import { useOutlet } from 'react-router-dom'
import MailboxPage, { Spinner } from './MailboxPage'

/**
 * List plus reading pane. From 1280px wide both sit side by side (Outlook's "right of list");
 * narrower screens show the list, or the open message alone.
 */
export default function MailView() {
  const reader = useOutlet()
  return (
    <div className="flex min-h-0 flex-1">
      <div className={`flex min-w-0 flex-col xl:w-[440px] xl:flex-none xl:border-r xl:border-divider 2xl:w-[500px] ${reader ? 'max-xl:hidden' : 'flex-1'}`}>
        <MailboxPage />
      </div>
      {reader ? (
        <div className="flex min-w-0 flex-1 flex-col">
          <Suspense fallback={<Spinner />}>{reader}</Suspense>
        </div>
      ) : (
        <div className="hidden flex-1 flex-col items-center justify-center gap-3 bg-surface-3/50 px-8 text-center xl:flex">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-surface-2 text-fg-subtle">
            <MailOpen className="size-8" strokeWidth={1.5} aria-hidden />
          </span>
          <p className="text-base font-semibold text-fg">Nothing open</p>
          <p className="max-w-xs text-sm text-fg-muted">Pick a conversation from the list to read it here.</p>
        </div>
      )}
    </div>
  )
}
