import { MailOpen } from 'lucide-react'
import { Suspense, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { useOutlet } from 'react-router-dom'
import { LIST_WIDTH, useListWidth } from '@/components/mail/useListWidth'
import MailboxPage, { Spinner } from './MailboxPage'

/**
 * List plus reading pane. From 1280px wide both sit side by side (Outlook's "right of list"), with a divider to drag;
 * narrower screens show the list, or the open message alone.
 */
export default function MailView() {
  const reader = useOutlet()
  const [width, resize] = useListWidth()

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    // Pointer capture keeps the drag alive while the cursor is over the message's iframe.
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const pane = e.currentTarget.parentElement!.getBoundingClientRect()
    resize(Math.min(e.clientX - pane.left, pane.width / 2)) // the open message keeps at least half
  }
  const keys = (e: KeyboardEvent) => {
    const to = { ArrowLeft: width - LIST_WIDTH.step, ArrowRight: width + LIST_WIDTH.step, Home: LIST_WIDTH.min, End: LIST_WIDTH.max }[e.key]
    if (to === undefined) return
    e.preventDefault()
    resize(to)
  }

  return (
    <div className="flex min-h-0 flex-1">
      <div
        style={{ '--list-width': `${width}px` } as CSSProperties}
        className={`flex min-w-0 flex-col xl:w-(--list-width) xl:max-w-[50%] xl:flex-none ${reader ? 'max-xl:hidden' : 'flex-1'}`}
      >
        <MailboxPage />
      </div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize message list"
        aria-valuemin={LIST_WIDTH.min}
        aria-valuemax={LIST_WIDTH.max}
        aria-valuenow={width}
        tabIndex={0}
        title="Drag to resize. Double-click to reset."
        onPointerDown={(e) => {
          e.preventDefault() // no text selection while dragging
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={drag}
        onDoubleClick={() => resize(LIST_WIDTH.initial)}
        onKeyDown={keys}
        className="group relative z-10 hidden w-px shrink-0 cursor-col-resize touch-none bg-divider outline-none xl:block"
      >
        {/* A wider invisible grab area around the 1px line. */}
        <span className="absolute inset-y-0 -left-1 w-[9px] group-hover:bg-primary/40 group-focus-visible:bg-primary/60 group-active:bg-primary/60" />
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
