import { Archive, CheckSquare, Mail, MailOpen, Paperclip, Square, Star, Trash2 } from 'lucide-react'
import type { MouseEvent, ReactNode } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { displayName, listDate } from '@/features/mail/format'
import type { MessageSummary } from '@/features/mail/mailApi'

interface Props {
  message: MessageSummary
  selected: boolean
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
      className="inline-flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-hover hover:text-fg"
    >
      {children}
    </button>
  )
}

export function MessageRow({ message: m, selected, showRecipient, timeZone, label, onOpen, onSelect, onStar, onArchive, onDelete, onToggleRead }: Props) {
  const who = showRecipient ? `To: ${m.to.map(displayName).join(', ') || '(no recipients)'}` : displayName(m.from[0])
  const subject = m.subject || '(no subject)'
  const unread = !m.seen
  const date = listDate(m.date, timeZone)
  const stop = (fn: () => void) => (e: MouseEvent) => {
    e.stopPropagation()
    fn()
  }

  return (
    <li
      onClick={onOpen}
      onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && onOpen()}
      tabIndex={0}
      aria-label={`${unread ? 'Unread, ' : ''}${who}, ${subject}, ${date}`}
      className={`group relative flex cursor-pointer items-center gap-1 border-b border-divider px-2 text-sm transition-shadow
        focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary
        hover:z-10 hover:shadow-[inset_1px_0_0_#dadce0,inset_-1px_0_0_#dadce0,0_1px_2px_0_rgba(60,64,67,.3),0_1px_3px_1px_rgba(60,64,67,.15)]
        max-md:py-3 md:h-10 md:pl-1 md:pr-4
        ${selected ? 'bg-primary-container' : unread ? 'bg-surface' : 'bg-surface-3'}`}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={selected}
        aria-label={`Select: ${subject}`}
        onClick={stop(onSelect)}
        className="hidden size-10 shrink-0 items-center justify-center rounded-full text-fg-subtle hover:bg-hover md:inline-flex"
      >
        {selected ? <CheckSquare className="size-[18px] text-fg" /> : <Square className="size-[18px]" />}
      </button>
      <button type="button" onClick={stop(onSelect)} aria-hidden tabIndex={-1} className="self-start md:hidden">
        {selected ? (
          <span className="flex size-10 items-center justify-center rounded-full bg-primary text-on-primary">
            <CheckSquare className="size-5" />
          </span>
        ) : (
          <Avatar name={who.replace(/^To: /, '')} className="size-10 text-lg" />
        )}
      </button>

      <button
        type="button"
        aria-label={m.flagged ? 'Starred' : 'Not starred'}
        aria-pressed={m.flagged}
        onClick={stop(onStar)}
        className="hidden size-10 shrink-0 items-center justify-center rounded-full hover:bg-hover md:inline-flex"
      >
        <Star className={`size-[18px] ${m.flagged ? 'fill-[#f4b400] text-[#f4b400]' : 'text-fg-subtle'}`} />
      </button>

      {/* desktop: one line; mobile: three lines */}
      <div className="flex min-w-0 flex-1 max-md:ml-3 max-md:flex-col md:items-center md:gap-3">
        <div className="flex min-w-0 items-baseline gap-2 md:w-[184px] md:shrink-0">
          <span className={`truncate ${unread ? 'font-bold text-fg' : 'text-fg'}`}>{who}</span>
          <span className={`ml-auto shrink-0 text-xs md:hidden ${unread ? 'font-bold text-fg' : 'text-fg-muted'}`}>{date}</span>
        </div>
        <div className="flex min-w-0 flex-1 items-baseline gap-1 max-md:flex-col max-md:gap-0">
          {label && <span className="shrink-0 rounded bg-surface-2 px-1.5 text-xs text-fg-muted">{label}</span>}
          <span className={`max-w-full truncate md:shrink-0 md:max-w-[60%] ${unread ? 'font-bold text-fg' : 'text-fg'}`}>{subject}</span>
          {m.snippet && (
            <span className="min-w-0 truncate text-fg-muted max-md:w-full">
              <span className="max-md:hidden"> - </span>
              {m.snippet}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center self-start md:hidden">
        <button type="button" aria-label={m.flagged ? 'Starred' : 'Not starred'} aria-pressed={m.flagged} onClick={stop(onStar)} className="p-2">
          <Star className={`size-5 ${m.flagged ? 'fill-[#f4b400] text-[#f4b400]' : 'text-fg-subtle'}`} />
        </button>
      </div>

      <div className="hidden shrink-0 items-center gap-2 pl-3 md:flex">
        {m.has_attachments && <Paperclip className="size-4 text-fg-subtle" aria-label="Has attachment" />}
        <span className={`w-16 text-right text-xs group-hover:hidden ${unread ? 'font-bold text-fg' : 'text-fg-muted'}`}>{date}</span>
        <div className="hidden items-center group-hover:flex">
          {onArchive && (
            <RowAction label="Archive" onClick={onArchive}>
              <Archive className="size-[18px]" />
            </RowAction>
          )}
          <RowAction label="Delete" onClick={onDelete}>
            <Trash2 className="size-[18px]" />
          </RowAction>
          <RowAction label={unread ? 'Mark as read' : 'Mark as unread'} onClick={onToggleRead}>
            {unread ? <MailOpen className="size-[18px]" /> : <Mail className="size-[18px]" />}
          </RowAction>
        </div>
      </div>
    </li>
  )
}
