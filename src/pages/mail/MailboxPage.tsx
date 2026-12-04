import { AlertTriangle, Archive, ChevronLeft, ChevronRight, Inbox, Loader2, type LucideIcon, Mail, MailOpen, MinusSquare, RotateCw, ShieldAlert, Square, Star, CheckSquare, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { showToast } from '@/features/ui/toastSlice'
import { SearchList } from './SearchPage'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { groupedRows, MessageRow } from '@/components/mail/MessageRow'
import { MoveMenu } from '@/components/mail/MoveMenu'
import { Button, IconButton, ToolButton } from '@/components/ui/Button'
import { restoreSession } from '@/features/auth/authSlice'
import type { CurrentFolder } from '@/features/mail/folders'
import { type Folder, mailApi, useEmptyFolderMutation, useMessagesQuery } from '@/features/mail/mailApi'
import { useCurrentFolder, useMessageActions } from '@/features/mail/useMail'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

function MailboxStatus() {
  const user = useAppSelector((s) => s.auth.user)
  if (!user) return null // signed out while mounted; the route guard takes over
  const failed = user.mailbox_status === 'failed'
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className={`flex size-16 items-center justify-center rounded-full ${failed ? 'bg-error/10 text-error' : 'bg-primary-container text-primary'}`}>
        {failed ? <AlertTriangle className="size-8" aria-hidden /> : <Loader2 className="size-8 animate-spin [animation-duration:2.5s]" aria-hidden />}
      </div>
      <h2 className="mt-6 text-lg font-semibold text-fg">{failed ? "We couldn't finish setting up your mailbox" : 'Your mailbox is being set up'}</h2>
      <p className="mt-2 max-w-md text-sm text-fg-muted">
        {failed ? (
          <>Something went wrong while creating <b className="font-medium text-fg">{user.email}</b>. Please contact support@techomato.com so we can fix it.</>
        ) : (
          <>We're preparing <b className="font-medium text-fg">{user.email}</b>. New mail will appear here as soon as it's ready.</>
        )}
      </p>
    </div>
  )
}

export function CenteredMessage({ children, onRetry, icon: Icon }: { children: string; onRetry?: () => void; icon?: LucideIcon }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-12 text-center text-sm text-fg-muted">
      {Icon && (
        <span className="flex size-14 items-center justify-center rounded-2xl bg-surface-2 text-fg-subtle">
          <Icon className="size-7" strokeWidth={1.6} aria-hidden />
        </span>
      )}
      <p className="max-w-sm text-pretty">{children}</p>
      {onRetry && (
        <Button variant="outlined" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

/** Placeholder rows while a list loads, shaped like the real ones. */
export const ListSkeleton = () => (
  <div role="status" className="min-h-0 flex-1 overflow-hidden border-t border-divider">
    <span className="sr-only">Loading</span>
    {Array.from({ length: 9 }, (_, i) => (
      <div key={i} className="flex gap-3 border-b border-divider py-3 pl-4 pr-3" aria-hidden>
        <span className="size-9 shrink-0 animate-pulse rounded-full bg-surface-2" />
        <span className="flex-1 space-y-2 pt-1">
          <span className="block h-3 animate-pulse rounded bg-surface-2" style={{ width: `${30 + ((i * 37) % 30)}%` }} />
          <span className="block h-3 animate-pulse rounded bg-surface-2" style={{ width: `${55 + ((i * 23) % 40)}%` }} />
        </span>
      </div>
    ))}
  </div>
)

export const Spinner = () => (
  <div className="flex flex-1 items-center justify-center" role="status">
    <Loader2 className="size-7 animate-spin text-primary" aria-hidden />
    <span className="sr-only">Loading</span>
  </div>
)

export default function MailboxPage() {
  const dispatch = useAppDispatch()
  const { ready, folders, folder, loading, error, refetch } = useCurrentFolder()
  const [checking, setChecking] = useState(false)
  // An open message names the tab itself; the list takes it back when the message closes.
  const { uid } = useParams()
  const unread = folder && !folder.flagged && folder.role !== 'drafts' ? (folders?.find((f) => f.name === folder.name)?.unread ?? 0) : 0
  useDocumentTitle(uid || !folder ? undefined : `${folder.label}${unread ? ` (${unread.toLocaleString()})` : ''}`)

  if (!ready) {
    const check = async () => {
      setChecking(true)
      await dispatch(restoreSession()) // picks up mailbox_status once provisioning finishes
      setChecking(false)
    }
    return (
      <>
        <div className="flex h-12 shrink-0 items-center px-2 sm:px-3">
          <IconButton label="Refresh" onClick={check} disabled={checking}>
            <RotateCw className={`size-[18px] ${checking ? 'animate-spin' : ''}`} />
          </IconButton>
        </div>
        <MailboxStatus />
      </>
    )
  }
  if (loading) return <ListSkeleton />
  if (error || !folders) return <CenteredMessage onRetry={refetch}>Can't load your folders right now.</CenteredMessage>
  if (!folder) return <Navigate to="/mail/inbox" replace />
  if (folder.flagged) return <SearchList key="starred" q="is:starred" title={folder.label} empty={folder.empty} />
  return <MessageList key={folder.path} folder={folder} folders={folders} unread={unread} />
}

const FILTERS = [
  { id: 'all', label: 'All', q: '' },
  { id: 'unread', label: 'Unread', q: 'is:unread' },
  { id: 'starred', label: 'Starred', q: 'is:starred' },
  { id: 'files', label: 'Has files', q: 'has:attachment' },
] as const
type FilterId = (typeof FILTERS)[number]['id']

const IN_TOKEN: Record<string, string> = { inbox: 'inbox', sent: 'sent', drafts: 'drafts', archive: 'archive', junk: 'spam', trash: 'trash' }
/** The search operator that scopes a search to this folder or label. */
const inFolder = (folder: CurrentFolder) => (folder.role ? `in:${IN_TOKEN[folder.role]}` : `in:"${folder.name}"`)

function FilterPills({ value, onChange }: { value: FilterId; onChange: (v: FilterId) => void }) {
  return (
    <div role="radiogroup" aria-label="Filter conversations" className="flex gap-1 overflow-x-auto">
      {FILTERS.map((f) => (
        <button
          key={f.id}
          type="button"
          role="radio"
          aria-checked={value === f.id}
          onClick={() => onChange(f.id)}
          className={`h-7 shrink-0 rounded-full px-3 text-xs pointer-coarse:h-11 font-semibold transition-colors ${
            value === f.id ? 'bg-fg text-surface' : 'bg-surface-2 text-fg-muted hover:bg-hover hover:text-fg'
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  )
}

function MessageList({ folder, folders, unread }: { folder: CurrentFolder; folders: Folder[]; unread: number }) {
  const Heading = useParams().uid ? 'h2' : 'h1' // an open message's subject is then the page's h1
  const [filter, setFilter] = useState<FilterId>('all')
  const active = FILTERS.find((f) => f.id === filter)!
  return (
    <>
      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-4 pb-2 pt-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <Heading className="truncate text-lg font-semibold text-fg">{folder.label}</Heading>
          {unread > 0 && <span className="shrink-0 text-xs font-semibold text-primary">{unread.toLocaleString()} unread</span>}
        </div>
        {folder.role !== 'drafts' && (
          <div className="ml-auto">
            <FilterPills value={filter} onChange={setFilter} />
          </div>
        )}
      </div>
      {active.q ? (
        <SearchList
          key={active.id}
          q={`${inFolder(folder)} ${active.q}`}
          title={`${folder.label}: ${active.label}`}
          empty={`No ${active.label.toLowerCase()} conversations in ${folder.label}.`}
          embedded
        />
      ) : (
        <FolderList folder={folder} folders={folders} />
      )}
    </>
  )
}

function FolderList({ folder, folders }: { folder: CurrentFolder; folders: Folder[] }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const timeZone = useAppSelector((s) => s.auth.user?.profile.timezone ?? 'UTC')
  const pageSize = useAppSelector((s) => s.auth.user?.profile.page_size ?? 50)
  const [cursors, setCursors] = useState<number[]>([]) // `before` of every page after the first
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const { data, isLoading, isFetching, error, refetch } = useMessagesQuery(
    { folder: folder.name, before: cursors.at(-1), limit: pageSize },
    { pollingInterval: 60_000 },
  )
  const actions = useMessageActions(folder, folders)

  const messages = data?.messages ?? []
  const sel = messages.filter((m) => selected.has(m.uid)).map((m) => m.uid)
  const all = sel.length > 0 && sel.length === messages.length
  const anyUnread = messages.some((m) => sel.includes(m.uid) && !m.seen)
  const anyUnstarred = messages.some((m) => sel.includes(m.uid) && !m.flagged)
  const showRecipient = folder.role === 'sent' || folder.role === 'drafts'
  // Keep the selection when the action is cancelled (delete-forever confirm) or fails, so it can be retried.
  const bulk = (fn: (uids: number[]) => unknown) => async () => {
    if ((await fn(sel)) !== false) setSelected(new Set())
  }
  const toggle = (uid: number) =>
    setSelected((s) => {
      const next = new Set(s)
      if (!next.delete(uid)) next.add(uid)
      return next
    })

  return (
    <>
      {actions.dialog}
      <div className="@container flex h-11 shrink-0 items-center gap-0.5 border-b border-divider px-2 sm:px-3">
        <IconButton label={all ? 'Deselect all' : 'Select all'} onClick={() => setSelected(new Set(all ? [] : messages.map((m) => m.uid)))} disabled={!messages.length}>
          {all ? <CheckSquare className="size-[18px]" /> : sel.length ? <MinusSquare className="size-[18px]" /> : <Square className="size-[18px]" />}
        </IconButton>
        {sel.length === 0 ? (
          <IconButton label="Refresh" onClick={() => dispatch(mailApi.util.invalidateTags(['Folders', 'List']))} disabled={isFetching}>
            <RotateCw className={`size-[18px] ${isFetching ? 'animate-spin' : ''}`} />
          </IconButton>
        ) : (
          <div className="flex min-w-0 items-center gap-0.5" role="toolbar" aria-label="Selected conversations">
            <span className="px-1.5 text-xs font-semibold tabular-nums text-primary">{sel.length}</span>
            {actions.canArchive && <ToolButton label="Archive" icon={Archive} onClick={bulk(actions.archive)} />}
            <ToolButton label={actions.deleteForever ? 'Delete forever' : 'Delete'} icon={Trash2} onClick={bulk(actions.remove)} />
            {actions.canSpam && <ToolButton label="Report spam" icon={ShieldAlert} onClick={bulk(actions.spam)} />}
            {folder.role === 'junk' && <ToolButton label="Not spam" icon={Inbox} onClick={bulk(actions.moveToInbox)} />}
            {actions.canMoveToInbox && folder.role !== 'junk' && <ToolButton label="Move to Inbox" icon={Inbox} onClick={bulk(actions.moveToInbox)} />}
            <ToolButton label={anyUnread ? 'Mark as read' : 'Mark as unread'} icon={anyUnread ? MailOpen : Mail} onClick={bulk((uids) => actions.setSeen(uids, anyUnread))} />
            <ToolButton label={anyUnstarred ? 'Star' : 'Remove star'} icon={Star} onClick={bulk((uids) => actions.setFlagged(uids, anyUnstarred))} />
            <MoveMenu folders={folders} current={folder.name} onMove={(to, label) => bulk((uids) => actions.moveToFolder(uids, to, label))()} />
          </div>
        )}
        {data && data.total > 0 && (
          <div className="ml-auto flex shrink-0 items-center gap-0.5 text-xs text-fg-muted">
            <span className="px-1 tabular-nums">
              {(data.offset + 1).toLocaleString()}–{(data.offset + messages.length).toLocaleString()} of {data.total.toLocaleString()}
            </span>
            <IconButton label="Newer" disabled={!cursors.length} onClick={() => setCursors((c) => c.slice(0, -1))}>
              <ChevronLeft className="size-5" />
            </IconButton>
            <IconButton label="Older" disabled={!data.next_cursor} onClick={() => setCursors((c) => [...c, data.next_cursor!])}>
              <ChevronRight className="size-5" />
            </IconButton>
          </div>
        )}
      </div>

      {(folder.role === 'trash' || folder.role === 'junk') && messages.length > 0 && <EmptyBar folder={folder} />}
      {isLoading ? (
        <ListSkeleton />
      ) : error && !data ? (
        <CenteredMessage onRetry={refetch}>{error.message ?? "Can't load messages."}</CenteredMessage>
      ) : !messages.length ? (
        <CenteredMessage icon={Inbox}>{folder.empty}</CenteredMessage>
      ) : (
        <ul aria-label={`${folder.label} conversations`} className="min-h-0 flex-1 overflow-y-auto max-md:pb-20">
          {groupedRows(messages, timeZone, (m) => (
            <MessageRow
              key={m.uid}
              message={m}
              selected={selected.has(m.uid)}
              active={location.pathname === `${folder.path}/${m.uid}`}
              showRecipient={showRecipient}
              timeZone={timeZone}
              onOpen={() => navigate(`${folder.path}/${m.uid}`)}
              onSelect={() => toggle(m.uid)}
              onStar={() => actions.setFlagged([m.uid], !m.flagged)}
              onArchive={actions.canArchive ? () => actions.archive([m.uid]) : undefined}
              onDelete={() => actions.remove([m.uid])}
              onToggleRead={() => actions.setSeen([m.uid], !m.seen)}
            />
          ))}
        </ul>
      )}
    </>
  )
}

/** "Empty Trash now" / "Delete all spam messages now", with Gmail's confirmation. */
function EmptyBar({ folder }: { folder: CurrentFolder }) {
  const dispatch = useAppDispatch()
  const [confirming, setConfirming] = useState(false)
  const [empty, { isLoading }] = useEmptyFolderMutation()
  const what = folder.role === 'trash' ? 'Empty Trash now' : 'Delete all spam messages now'
  const run = async () => {
    const r = await empty(folder.name)
    setConfirming(false)
    if ('data' in r && r.data) dispatch(showToast(`${r.data.deleted.toLocaleString()} conversation${r.data.deleted === 1 ? '' : 's'} deleted forever.`))
    else dispatch(showToast("Couldn't empty this folder.", 'error'))
  }
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-divider bg-surface-3 px-4 py-2 text-center text-xs text-fg-muted">
      <span>Deleting from here is permanent.</span>
      <button type="button" className="min-h-6 font-medium text-primary hover:underline pointer-coarse:min-h-11" onClick={() => setConfirming(true)}>
        {what}
      </button>
      <Dialog
        open={confirming}
        title="Confirm deleting messages"
        onClose={() => setConfirming(false)}
        actions={
          <>
            <Button variant="text" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button variant="text" onClick={run} disabled={isLoading}>
              OK
            </Button>
          </>
        }
      >
        This action will affect all conversations in {folder.label}. Deleted messages can't be recovered.
      </Dialog>
    </div>
  )
}
