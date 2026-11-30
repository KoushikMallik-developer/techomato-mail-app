import { AlertTriangle, Archive, ChevronLeft, ChevronRight, Inbox, Loader2, Mail, MailOpen, MinusSquare, RotateCw, ShieldAlert, Square, CheckSquare, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Dialog } from '@/components/ui/Dialog'
import { showToast } from '@/features/ui/toastSlice'
import { SearchList } from './SearchPage'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { MessageRow } from '@/components/mail/MessageRow'
import { Button, IconButton } from '@/components/ui/Button'
import { restoreSession } from '@/features/auth/authSlice'
import type { CurrentFolder } from '@/features/mail/folders'
import { type Folder, mailApi, useEmptyFolderMutation, useMessagesQuery } from '@/features/mail/mailApi'
import { useCurrentFolder, useMessageActions } from '@/features/mail/useMail'

function MailboxStatus() {
  const user = useAppSelector((s) => s.auth.user)
  if (!user) return null // signed out while mounted; the route guard takes over
  const failed = user.mailbox_status === 'failed'
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
      <div className={`flex size-16 items-center justify-center rounded-full ${failed ? 'bg-error/10 text-error' : 'bg-primary-container text-primary'}`}>
        {failed ? <AlertTriangle className="size-8" aria-hidden /> : <Loader2 className="size-8 animate-spin [animation-duration:2.5s]" aria-hidden />}
      </div>
      <h2 className="mt-6 text-[22px] text-fg">{failed ? "We couldn't finish setting up your mailbox" : 'Your mailbox is being set up'}</h2>
      <p className="mt-2 max-w-md text-sm text-fg-muted">
        {failed ? (
          <>Something went wrong while creating <b className="font-medium text-fg">{user.email}</b>. Please contact support so we can fix it.</>
        ) : (
          <>We're preparing <b className="font-medium text-fg">{user.email}</b>. New mail will appear here as soon as it's ready.</>
        )}
      </p>
    </div>
  )
}

export function CenteredMessage({ children, onRetry }: { children: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center text-sm text-fg-muted">
      <p>{children}</p>
      {onRetry && (
        <Button variant="outlined" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  )
}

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

  if (!ready) {
    const check = async () => {
      setChecking(true)
      await dispatch(restoreSession()) // picks up mailbox_status once provisioning finishes
      setChecking(false)
    }
    return (
      <>
        <div className="flex h-12 shrink-0 items-center px-2 sm:px-4">
          <IconButton label="Refresh" onClick={check} disabled={checking}>
            <RotateCw className={`size-[18px] ${checking ? 'animate-spin' : ''}`} />
          </IconButton>
        </div>
        <MailboxStatus />
      </>
    )
  }
  if (loading) return <Spinner />
  if (error || !folders) return <CenteredMessage onRetry={refetch}>Can't load your folders right now.</CenteredMessage>
  if (!folder) return <Navigate to="/mail/inbox" replace />
  if (folder.flagged) return <SearchList key="starred" q="is:starred" title={folder.label} empty={folder.empty} />
  return <MessageList key={folder.path} folder={folder} folders={folders} />
}

function MessageList({ folder, folders }: { folder: CurrentFolder; folders: Folder[] }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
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
  const showRecipient = folder.role === 'sent' || folder.role === 'drafts'
  const bulk = (fn: (uids: number[]) => unknown) => () => {
    fn(sel)
    setSelected(new Set())
  }
  const toggle = (uid: number) =>
    setSelected((s) => {
      const next = new Set(s)
      if (!next.delete(uid)) next.add(uid)
      return next
    })

  return (
    <>
      <h1 className="sr-only">{folder.label}</h1>
      <div className="flex h-12 shrink-0 items-center gap-1 px-2 sm:px-4">
        <IconButton label={all ? 'Deselect all' : 'Select all'} onClick={() => setSelected(new Set(all ? [] : messages.map((m) => m.uid)))} disabled={!messages.length}>
          {all ? <CheckSquare className="size-[18px]" /> : sel.length ? <MinusSquare className="size-[18px]" /> : <Square className="size-[18px]" />}
        </IconButton>
        {sel.length === 0 ? (
          <IconButton label="Refresh" onClick={() => dispatch(mailApi.util.invalidateTags(['Folders', 'List']))} disabled={isFetching}>
            <RotateCw className={`size-[18px] ${isFetching ? 'animate-spin' : ''}`} />
          </IconButton>
        ) : (
          <div className="flex items-center gap-1" role="toolbar" aria-label="Selected conversations">
            {actions.canArchive && (
              <IconButton label="Archive" onClick={bulk(actions.archive)}>
                <Archive className="size-[18px]" />
              </IconButton>
            )}
            {actions.canSpam && (
              <IconButton label="Report spam" onClick={bulk(actions.spam)}>
                <ShieldAlert className="size-[18px]" />
              </IconButton>
            )}
            {folder.role === 'junk' && (
              <IconButton label="Not spam" onClick={bulk(actions.moveToInbox)}>
                <Inbox className="size-[18px]" />
              </IconButton>
            )}
            <IconButton label={actions.deleteForever ? 'Delete forever' : 'Delete'} onClick={bulk(actions.remove)}>
              <Trash2 className="size-[18px]" />
            </IconButton>
            <IconButton label={anyUnread ? 'Mark as read' : 'Mark as unread'} onClick={bulk((uids) => actions.setSeen(uids, anyUnread))}>
              {anyUnread ? <MailOpen className="size-[18px]" /> : <Mail className="size-[18px]" />}
            </IconButton>
            {actions.canMoveToInbox && folder.role !== 'junk' && (
              <IconButton label="Move to Inbox" onClick={bulk(actions.moveToInbox)}>
                <Inbox className="size-[18px]" />
              </IconButton>
            )}
          </div>
        )}
        {data && data.total > 0 && (
          <div className="ml-auto flex items-center gap-1 text-xs text-fg-muted">
            <span className="hidden px-2 tabular-nums sm:inline">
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
        <Spinner />
      ) : error && !data ? (
        <CenteredMessage onRetry={refetch}>{error.message ?? "Can't load messages."}</CenteredMessage>
      ) : !messages.length ? (
        <CenteredMessage>{folder.empty}</CenteredMessage>
      ) : (
        <ul aria-label={`${folder.label} conversations`} className="min-h-0 flex-1 overflow-y-auto border-t border-divider">
          {messages.map((m) => (
            <MessageRow
              key={m.uid}
              message={m}
              selected={selected.has(m.uid)}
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
    <div className="flex shrink-0 items-center justify-center gap-2 bg-surface-3 px-4 py-2.5 text-center text-sm text-fg-muted">
      <span>Messages here can be deleted forever.</span>
      <button type="button" className="font-medium text-primary hover:underline" onClick={() => setConfirming(true)}>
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
