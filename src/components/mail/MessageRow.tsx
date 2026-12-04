import { Archive, Check, Mail, MailOpen, Paperclip, Square, Star, Trash2 } from 'lucide-react'
import type { MouseEvent, ReactNode } from 'react'
import { useAppSelector } from '@/app/store'
import { Avatar } from '@/components/ui/Avatar'
import { dateGroup, displayName, listDate } from '@/features/mail/format'
import type { MessageSummary } from '@/features/mail/mailApi'

interface Props {
  message: MessageSummary
  selected: boolean
  /** Open in the reading pane right now */
  active?: boolean
  showRecipient: boolean
  timeZone: string
  /** Folder chip, shown in search results for mail outside the Inbox */
  label?: string
  onOpen: () => void
  onSelect: () => void
  onStar: () => void
  onArchive?: () => void
  onDelete: () => void
  onToggleRead: () => void
}

function RowAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e: MouseEvent) => {
        e.stopPropagation()
        onClick()
      }}
      className="relative z-10 inline-flex size-8 items-center justify-center rounded-md text-fg-muted hover:bg-hover hover:text-fg pointer-coarse:size-11"
    >
      {children}
    </button>
  )
}

/**
 * One conversation, Outlook-style: sender and date, then subject and preview.
 * Density: compact drops the avatar, comfortable gives the preview its own line.
 */
export function MessageRow({ message: m, selected, active, showRecipient, timeZone, label, onOpen, onSelect, onStar, onArchive, onDelete, onToggleRead }: Props) {
  const density = useAppSelector((s) => s.auth.user?.profile.density ?? 'default')
  const who = showRecipient ? `To: ${m.to.map(displayName).join(', ') || '(no recipients)'}` : displayName(m.from[0])
  const subject = m.subject || '(no subject)'
  const unread = !m.seen
  const date = listDate(m.date, timeZone)
  const compact = density === 'compact'
  const stop = (fn: () => void) => (e: MouseEvent) => {
    e.stopPropagation()
    fn()
  }
  const star = (
    <button
      type="button"
      aria-label={m.flagged ? 'Starred' : 'Not starred'}
      aria-pressed={m.flagged}
      onClick={stop(onStar)}
      className={`relative z-10 -my-1 inline-flex size-7 shrink-0 pointer-coarse:size-10 items-center justify-center rounded-md hover:bg-hover
        ${m.flagged ? '' : 'text-fg-subtle md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100'}`}
    >
      <Star className={`size-4 ${m.flagged ? 'fill-star text-star' : ''}`} />
    </button>
  )

  return (
    <li
      onClick={onOpen}
      aria-current={active || undefined}
      className={`group relative flex cursor-pointer gap-3 border-b border-divider pl-4 pr-3 text-sm transition-colors
        ${compact ? 'py-1.5' : density === 'comfortable' ? 'py-3' : 'py-2.5'}
        ${selected ? 'bg-primary-container' : active ? 'bg-primary-container/60' : unread ? 'bg-surface hover:bg-surface-3' : 'bg-surface-3/60 hover:bg-hover'}`}
    >
      {/* The row's one tab stop: a button over the whole row, so screen readers announce it as
          "Unread, sender, subject, date, button" inside a real list item. The controls below sit above it.
          shortcut: it covers the row text, so it can't be mouse-selected (as in Gmail); lift text above it if users ask. */}
      <button
        type="button"
        aria-label={`${unread ? 'Unread, ' : ''}${who}, ${subject}, ${date}`}
        onClick={stop(onOpen)}
        className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
      />
      {unread && <span className="absolute left-1.5 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-primary" aria-hidden />}
      <button
        type="button"
        role="checkbox"
        aria-checked={selected}
        aria-label={`Select: ${subject}`}
        onClick={stop(onSelect)}
        className={`relative z-10 inline-flex shrink-0 items-center justify-center rounded-full pointer-coarse:after:absolute pointer-coarse:after:-inset-1 ${compact ? 'mt-px size-5 rounded-md pointer-coarse:after:-inset-2.5' : 'mt-0.5 size-9'}`}
      >
        {compact ? (
          selected ? (
            <span className="flex size-[18px] items-center justify-center rounded bg-primary text-on-primary">
              <Check className="size-3.5" strokeWidth={3} />
            </span>
          ) : (
            <Square className="size-[18px] text-fg-subtle" />
          )
        ) : selected ? (
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-on-primary">
            <Check className="size-[18px]" strokeWidth={2.6} />
          </span>
        ) : (
          <>
            <Avatar name={who.replace(/^To: /, '')} className="size-9 text-md md:group-hover:opacity-0" />
            <span className="absolute inset-0 hidden items-center justify-center rounded-full border-2 border-outline bg-surface md:group-hover:flex" aria-hidden />
          </>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex h-5 items-center gap-2">
          <span className={`min-w-0 flex-1 truncate ${unread ? 'font-bold text-fg' : 'text-fg'}`}>{who}</span>
          {m.has_attachments && <Paperclip className="size-3.5 shrink-0 text-fg-subtle" aria-label="Has attachment" />}
          <span className={`shrink-0 text-xs tabular-nums md:group-hover:hidden md:group-focus-within:hidden ${unread ? 'font-bold text-primary-hover' : 'text-fg-muted'}`}>{date}</span>
          <div className="-my-1.5 hidden items-center md:group-hover:flex md:group-focus-within:flex">
            {onArchive && (
              <RowAction label="Archive" onClick={onArchive}>
                <Archive className="size-4" />
              </RowAction>
            )}
            <RowAction label="Delete" onClick={onDelete}>
              <Trash2 className="size-4" />
            </RowAction>
            <RowAction label={unread ? 'Mark as read' : 'Mark as unread'} onClick={onToggleRead}>
              {unread ? <MailOpen className="size-4" /> : <Mail className="size-4" />}
            </RowAction>
          </div>
        </div>
        <div className="mt-0.5 flex items-center gap-2">
          <p className="min-w-0 flex-1 truncate">
            {label && <span className="mr-1.5 rounded bg-surface-2 px-1.5 py-px text-xs text-fg-muted">{label}</span>}
            <span className={unread ? 'font-bold text-fg' : 'text-fg'}>{subject}</span>
            {m.snippet && density !== 'comfortable' && <span className="text-fg-muted"> — {m.snippet}</span>}
          </p>
          {star}
        </div>
        {m.snippet && density === 'comfortable' && <p className="mt-0.5 truncate text-fg-muted">{m.snippet}</p>}
      </div>
    </li>
  )
}

/** Rows with sticky date-section headers between them (Today, Yesterday, …). */
export function groupedRows<T extends MessageSummary>(items: T[], timeZone: string, row: (m: T) => ReactNode): ReactNode[] {
  let last = ''
  return items.flatMap((m) => {
    const group = dateGroup(m.date, timeZone)
    const out: ReactNode[] = []
    if (group !== last) {
      last = group
      out.push(
        <li key={`group-${group}`} aria-hidden className="sticky top-0 z-[11] border-b border-divider bg-surface-3 px-4 py-1.5 text-xs font-semibold text-fg-muted">
          {group}
        </li>,
      )
    }
    out.push(row(m))
    return out
  })
}
