import { Archive, Mail, MailOpen, RotateCw, SearchX, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { groupedRows, MessageRow } from '@/components/mail/MessageRow'
import { IconButton, ToolButton } from '@/components/ui/Button'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { byRole, FOLDERS, labelPath, MORE_FOLDERS } from '@/features/mail/folders'
import { type Folder, mailApi, type SearchHit, useDeleteMessagesMutation, useMoveMutation, useSearchQuery, useSetFlagsMutation } from '@/features/mail/mailApi'
import { useCurrentFolder } from '@/features/mail/useMail'
import { showToast } from '@/features/ui/toastSlice'
import { CenteredMessage, ListSkeleton } from './MailboxPage'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

/** Route of a message in `folder`: /mail/inbox/12, /mail/label/Work/3, … */
export function messagePath(folder: string, uid: number, folders: Folder[]) {
  const role = folders.find((f) => f.name === folder)?.role
  const view = role && [...FOLDERS, ...MORE_FOLDERS].find((v) => v.role === role && !v.flagged)
  return view ? `/mail/${view.key}/${uid}` : `${labelPath(folder)}/${uid}`
}

const groupByFolder = (hits: SearchHit[]) =>
  hits.reduce<Record<string, number[]>>((acc, m) => ((acc[m.folder] ??= []).push(m.uid), acc), {})

const keyOf = (m: SearchHit) => `${m.folder}\u0000${m.uid}`

/** Results across folders, newest first. Also backs Starred (is:starred). */
export function SearchList({ q, title, empty, embedded }: { q: string; title: string; empty: string; /** inside a folder view, which owns the heading */ embedded?: boolean }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { folders = [] } = useCurrentFolder()
  const timeZone = useAppSelector((s) => s.auth.user?.profile.timezone ?? 'UTC')
  const { data, isLoading, isFetching, error, refetch } = useSearchQuery(q, { pollingInterval: 60_000 })
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [flags] = useSetFlagsMutation()
  const [move] = useMoveMutation()
  const [del] = useDeleteMessagesMutation()
  const { ask, dialog } = useConfirm()

  const messages = data?.messages ?? []
  const sel = messages.filter((m) => selected.has(keyOf(m)))
  const archive = byRole(folders, 'archive')?.name
  const each = async (hits: SearchHit[], fn: (folder: string, uids: number[]) => Promise<unknown>, done?: string) => {
    await Promise.all(Object.entries(groupByFolder(hits)).map(([folder, uids]) => fn(folder, uids)))
    setSelected(new Set())
    dispatch(mailApi.util.invalidateTags(['List', 'Folders']))
    if (done) dispatch(showToast(hits.length === 1 ? `Conversation ${done}.` : `${hits.length} conversations ${done}.`))
  }
  const toArchive = (hits: SearchHit[]) =>
    archive && each(hits.filter((m) => m.folder !== archive), (folder, uids) => move({ folder, uids, to: archive }), 'archived')
  const trash = byRole(folders, 'trash')?.name
  const toTrash = async (hits: SearchHit[]) => {
    const forever = hits.filter((m) => m.folder === trash).length // the server deletes these for good
    if (
      forever &&
      !(await ask({
        title: forever === 1 ? 'Delete a conversation forever?' : `Delete ${forever} conversations forever?`,
        body: "Those in Trash are removed from the server and can't be recovered.",
        confirm: 'Delete forever',
        danger: true,
      }))
    )
      return
    await each(hits, (folder, uids) => del({ folder, uids }), 'deleted')
  }
  const setSeen = (hits: SearchHit[], seen: boolean) => each(hits, (folder, uids) => flags({ folder, uids, seen }))
  const anyUnread = sel.some((m) => !m.seen)

  return (
    <>
      {dialog}
      {!embedded && <h1 className="truncate px-4 pb-2 pt-3 text-lg font-semibold text-fg">{title}</h1>}
      <div className="@container flex h-11 shrink-0 items-center gap-0.5 border-b border-divider px-2 sm:px-3">
        {sel.length === 0 ? (
          <IconButton label="Refresh" onClick={() => refetch()} disabled={isFetching}>
            <RotateCw className={`size-[18px] ${isFetching ? 'animate-spin' : ''}`} />
          </IconButton>
        ) : (
          <div className="flex items-center gap-1" role="toolbar" aria-label="Selected conversations">
            <span className="px-1.5 text-xs font-semibold tabular-nums text-primary">{sel.length}</span>
            {archive && <ToolButton label="Archive" icon={Archive} onClick={() => toArchive(sel)} />}
            <ToolButton label="Delete" icon={Trash2} onClick={() => toTrash(sel)} />
            <ToolButton label={anyUnread ? 'Mark as read' : 'Mark as unread'} icon={anyUnread ? MailOpen : Mail} onClick={() => setSeen(sel, anyUnread)} />
          </div>
        )}
        {data && data.total > 0 && (
          <span className="ml-auto px-2 text-xs tabular-nums text-fg-muted">
            {messages.length < data.total ? `${messages.length} of many` : `${data.total.toLocaleString()} result${data.total === 1 ? '' : 's'}`}
          </span>
        )}
      </div>
      {isLoading ? (
        <ListSkeleton />
      ) : error && !data ? (
        <CenteredMessage onRetry={refetch}>{error.message ?? "Can't search right now."}</CenteredMessage>
      ) : !messages.length ? (
        <CenteredMessage icon={q === 'is:starred' ? Star : SearchX}>{empty}</CenteredMessage>
      ) : (
        <ul aria-label={title} className="min-h-0 flex-1 overflow-y-auto max-md:pb-20">
          {groupedRows(messages, timeZone, (m) => (
            <MessageRow
              key={keyOf(m)}
              message={m}
              selected={selected.has(keyOf(m))}
              showRecipient={false}
              timeZone={timeZone}
              label={folders.find((f) => f.name === m.folder)?.role === 'inbox' ? undefined : m.folder}
              onOpen={() => navigate(messagePath(m.folder, m.uid, folders), { state: { back: location.pathname } })}
              onSelect={() =>
                setSelected((s) => {
                  const next = new Set(s)
                  if (!next.delete(keyOf(m))) next.add(keyOf(m))
                  return next
                })
              }
              onStar={() => each([m], (folder, uids) => flags({ folder, uids, flagged: !m.flagged }))}
              onArchive={archive && m.folder !== archive ? () => toArchive([m]) : undefined}
              onDelete={() => toTrash([m])}
              onToggleRead={() => setSeen([m], !m.seen)}
            />
          ))}
        </ul>
      )}
    </>
  )
}

export default function SearchPage() {
  const { q = '' } = useParams()
  useDocumentTitle(q ? `Search: ${q}` : 'Search')
  const { ready } = useCurrentFolder()
  if (!ready) return <CenteredMessage>Your mailbox is still being set up.</CenteredMessage>
  return <SearchList key={q} q={q} title={`Search results for ${q}`} empty="No messages matched your search." />
}
