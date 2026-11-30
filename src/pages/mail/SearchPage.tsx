import { Archive, Mail, MailOpen, RotateCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { MessageRow } from '@/components/mail/MessageRow'
import { IconButton } from '@/components/ui/Button'
import { byRole, FOLDERS, labelPath, MORE_FOLDERS } from '@/features/mail/folders'
import { type Folder, mailApi, type SearchHit, useDeleteMessagesMutation, useMoveMutation, useSearchQuery, useSetFlagsMutation } from '@/features/mail/mailApi'
import { useCurrentFolder } from '@/features/mail/useMail'
import { showToast } from '@/features/ui/toastSlice'
import { CenteredMessage, Spinner } from './MailboxPage'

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
export function SearchList({ q, title, empty }: { q: string; title: string; empty: string }) {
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
  const toTrash = (hits: SearchHit[]) => each(hits, (folder, uids) => del({ folder, uids }), 'deleted')
  const setSeen = (hits: SearchHit[], seen: boolean) => each(hits, (folder, uids) => flags({ folder, uids, seen }))
  const anyUnread = sel.some((m) => !m.seen)

  return (
    <>
      <h1 className="sr-only">{title}</h1>
      <div className="flex h-12 shrink-0 items-center gap-1 px-2 sm:px-4">
        {sel.length === 0 ? (
          <IconButton label="Refresh" onClick={() => refetch()} disabled={isFetching}>
            <RotateCw className={`size-[18px] ${isFetching ? 'animate-spin' : ''}`} />
          </IconButton>
        ) : (
          <div className="flex items-center gap-1" role="toolbar" aria-label="Selected conversations">
            {archive && (
              <IconButton label="Archive" onClick={() => toArchive(sel)}>
                <Archive className="size-[18px]" />
              </IconButton>
            )}
            <IconButton label="Delete" onClick={() => toTrash(sel)}>
              <Trash2 className="size-[18px]" />
            </IconButton>
            <IconButton label={anyUnread ? 'Mark as read' : 'Mark as unread'} onClick={() => setSeen(sel, anyUnread)}>
              {anyUnread ? <MailOpen className="size-[18px]" /> : <Mail className="size-[18px]" />}
            </IconButton>
          </div>
        )}
        {data && data.total > 0 && (
          <span className="ml-auto px-2 text-xs tabular-nums text-fg-muted">
            {messages.length < data.total ? `${messages.length} of many` : `${data.total.toLocaleString()} result${data.total === 1 ? '' : 's'}`}
          </span>
        )}
      </div>
      {isLoading ? (
        <Spinner />
      ) : error && !data ? (
        <CenteredMessage onRetry={refetch}>{error.message ?? "Can't search right now."}</CenteredMessage>
      ) : !messages.length ? (
        <CenteredMessage>{empty}</CenteredMessage>
      ) : (
        <ul aria-label={title} className="min-h-0 flex-1 overflow-y-auto border-t border-divider">
          {messages.map((m) => (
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
  const { ready } = useCurrentFolder()
  if (!ready) return <CenteredMessage>Your mailbox is still being set up.</CenteredMessage>
  return <SearchList key={q} q={q} title={`Search results for ${q}`} empty="No messages matched your search." />
}
