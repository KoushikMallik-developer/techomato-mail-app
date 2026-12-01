import { Archive, ArrowLeft, Download, File, FileArchive, FileImage, FileSpreadsheet, FileText, FileVideo, Forward, ImageOff, Inbox, type LucideIcon, Mail, Paperclip, Reply, ReplyAll, ShieldAlert, Star, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { MessageFrame } from '@/components/mail/MessageFrame'
import { Avatar, HUES } from '@/components/ui/Avatar'
import { Button, IconButton, ToolButton } from '@/components/ui/Button'
import { MoveMenu } from '@/components/mail/MoveMenu'
import { openCompose } from '@/features/compose/composeSlice'
import { draftInit, replyInit, type ReplyMode } from '@/features/compose/quote'
import type { CurrentFolder } from '@/features/mail/folders'
import { displayName, fileSize, fullDate } from '@/features/mail/format'
import { type Address, attachmentUrl, type Folder, useMessageQuery } from '@/features/mail/mailApi'
import { useCurrentFolder, useMessageActions } from '@/features/mail/useMail'
import { CenteredMessage, Spinner } from './MailboxPage'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'

export default function MessagePage() {
  const { uid } = useParams()
  const { ready, folders, folder, loading } = useCurrentFolder()
  const n = Number(uid)
  if (!ready) return <Navigate to="/mail/inbox" replace />
  if (loading || !folders) return <Spinner />
  if (!folder || !Number.isInteger(n) || n < 1) return <Navigate to="/mail/inbox" replace />
  if (folder.role === 'drafts') return <OpenDraft key={n} folder={folder} uid={n} />
  return <Reader key={`${folder.path}/${n}`} folder={folder} folders={folders} uid={n} />
}

/** Gmail opens drafts in the composer, not the reader. */
function OpenDraft({ folder, uid }: { folder: CurrentFolder; uid: number }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { data, error } = useMessageQuery({ folder: folder.name, uid }, { refetchOnMountOrArgChange: true })
  useEffect(() => {
    if (data) dispatch(openCompose(draftInit(data)))
    if (data || error) navigate(folder.path, { replace: true })
  }, [data, error, dispatch, navigate, folder.path])
  return <Spinner />
}

const recipients = (list: Address[], me: string) => list.map((a) => (a.email.toLowerCase() === me ? 'me' : displayName(a))).join(', ')

function Reader({ folder, folders, uid }: { folder: CurrentFolder; folders: Folder[]; uid: number }) {
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const user = useAppSelector((s) => s.auth.user)
  // Refetch on every open: opening is what marks the message read on the server.
  const { data: m, error, isLoading, refetch } = useMessageQuery({ folder: folder.name, uid }, { refetchOnMountOrArgChange: true })
  useDocumentTitle(m && (m.subject || '(no subject)'))
  const actions = useMessageActions(folder, folders)
  const [images, setImages] = useState(false)
  const location = useLocation()
  const back = () => navigate((location.state as { back?: string } | null)?.back ?? folder.path)
  const then = (action: (uids: number[]) => Promise<boolean>) => async () => {
    if (await action([uid])) back()
  }

  const me = user?.email.toLowerCase() ?? ''
  const respond = (mode: ReplyMode) => m && user && dispatch(openCompose(replyInit(m, mode, me, user.profile.timezone, user.profile.signature_html)))
  const manyRecipients = !!m && [...m.to, ...m.cc].filter((a) => a.email.toLowerCase() !== me).length > 1

  const toolbar = (
    <div className="@container flex h-12 shrink-0 items-center gap-0.5 overflow-x-auto border-b border-divider px-2 sm:px-3" role="toolbar" aria-label="Message actions">
      <IconButton label={`Back to ${folder.label}`} onClick={back}>
        <ArrowLeft className="size-[18px] xl:hidden" />
        <X className="size-[18px] max-xl:hidden" />
      </IconButton>
      {m && (
        <>
          <span className="mx-1 h-5 w-px shrink-0 bg-divider" aria-hidden />
          <ToolButton label="Reply" icon={Reply} onClick={() => respond('reply')} className="max-sm:hidden" />
          {manyRecipients && <ToolButton label="Reply all" icon={ReplyAll} onClick={() => respond('replyAll')} className="max-sm:hidden" />}
          <ToolButton label="Forward" icon={Forward} onClick={() => respond('forward')} className="max-sm:hidden" />
          <span className="mx-1 h-5 w-px shrink-0 bg-divider max-sm:hidden" aria-hidden />
          {actions.canArchive && <ToolButton label="Archive" icon={Archive} onClick={then(actions.archive)} />}
          <ToolButton label={actions.deleteForever ? 'Delete forever' : 'Delete'} icon={Trash2} onClick={then(actions.remove)} />
          {actions.canSpam && <ToolButton label="Report spam" icon={ShieldAlert} onClick={then(actions.spam)} />}
          {actions.canMoveToInbox && <ToolButton label={folder.role === 'junk' ? 'Not spam' : 'Move to Inbox'} icon={Inbox} onClick={then(actions.moveToInbox)} />}
          <ToolButton
            label="Mark as unread"
            icon={Mail}
            onClick={async () => {
              await actions.setSeen([uid], false)
              back()
            }}
          />
          <MoveMenu folders={folders} current={folder.name} onMove={(to, label) => void then((uids) => actions.moveToFolder(uids, to, label))()} />
        </>
      )}
      {actions.dialog}
    </div>
  )

  if (isLoading) return <>{toolbar}<Spinner /></>
  if (error || !m) {
    const gone = error && 'status' in error && error.status === 404
    return (
      <>
        {toolbar}
        <CenteredMessage onRetry={gone ? undefined : refetch}>{gone ? "This message doesn't exist anymore." : "Can't open this message right now."}</CenteredMessage>
      </>
    )
  }

  if (!user) return null // signed out while mounted; the route guard takes over
  const sender = m.from[0]
  const date = fullDate(m.date, user.profile.timezone)
  return (
    <>
      {toolbar}
      <article className="min-h-0 flex-1 overflow-y-auto pb-24 md:pb-12" aria-labelledby="message-subject">
        <div className="mx-auto max-w-[920px] px-4 sm:px-6">
          <h1 id="message-subject" className="break-words pb-4 pt-5 text-xl font-semibold leading-7 text-fg sm:text-[22px]">
            {m.subject || '(no subject)'}
            <span className="ml-2 inline-block translate-y-[-3px] rounded-md bg-surface-2 px-2 py-0.5 align-middle text-xs font-medium text-fg-muted">{folder.label}</span>
          </h1>

          <div className="flex items-start gap-3 border-y border-divider py-3">
            <Avatar name={displayName(sender)} className="size-10 text-base" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-sm font-bold text-fg">{displayName(sender)}</span>
                {sender?.name && sender.email && <span className="truncate text-xs text-fg-muted">&lt;{sender.email}&gt;</span>}
              </div>
              <p className="truncate text-xs text-fg-muted">
                to {recipients(m.to, me) || 'undisclosed recipients'}
                {m.cc.length > 0 && <>, cc {recipients(m.cc, me)}</>}
              </p>
              <p className="mt-0.5 text-xs tabular-nums text-fg-subtle sm:hidden">{date}</p>
            </div>
            <span className="hidden shrink-0 pt-0.5 text-xs tabular-nums text-fg-muted sm:inline">{date}</span>
            <div className="-mt-1 flex shrink-0 items-center">
              <IconButton label={m.flagged ? 'Starred' : 'Not starred'} aria-pressed={m.flagged} onClick={() => actions.setFlagged([uid], !m.flagged)}>
                <Star className={`size-[18px] ${m.flagged ? 'fill-star text-star' : ''}`} />
              </IconButton>
              <IconButton label="Reply" onClick={() => respond('reply')} className="sm:hidden">
                <Reply className="size-[18px]" />
              </IconButton>
            </div>
          </div>

          <div className="pt-4 sm:pl-[52px]">
            {m.has_remote_content && !images && (
              <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-divider bg-surface-3 px-3.5 py-2.5 text-sm text-fg">
                <ImageOff className="size-4 shrink-0 text-fg-muted" aria-hidden />
                <span className="flex-1">Images in this message are hidden to protect your privacy.</span>
                <button type="button" className="rounded-md px-2 py-1 font-semibold text-primary hover:bg-hover" onClick={() => setImages(true)}>
                  Display images below
                </button>
              </div>
            )}
            <MessageFrame html={m.html} showImages={images} />

            {m.attachments.length > 0 && (
              <section className="mt-6 border-t border-divider pt-4" aria-label="Attachments">
                <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold text-fg-muted">
                  <Paperclip className="size-3.5" aria-hidden />
                  {m.attachments.length === 1 ? 'One attachment' : `${m.attachments.length} attachments`}
                </h2>
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-2">
                  {m.attachments.map((a) => {
                    const { icon: Icon, tint } = fileKind(a.filename, a.content_type)
                    return (
                      <li key={a.index}>
                        <a
                          href={attachmentUrl(folder.name, uid, a.index)}
                          download={a.filename}
                          className="group flex items-center gap-3 rounded-lg border border-divider bg-surface px-3 py-2.5 transition-colors hover:border-outline hover:bg-surface-3"
                        >
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-md dark:brightness-150" style={{ backgroundColor: `${tint}1f`, color: tint }}>
                            <Icon className="size-5" aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-fg">{a.filename}</span>
                            <span className="block text-xs text-fg-muted">{fileSize(a.size)}</span>
                          </span>
                          <Download className="size-4 shrink-0 text-fg-subtle group-hover:text-fg" aria-label="Download" />
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            <section aria-label="Quick reply" className="mt-8 rounded-xl border border-divider bg-surface-3 p-3 sm:-ml-[52px]">
              <button
                type="button"
                onClick={() => respond('reply')}
                className="flex w-full items-center gap-3 rounded-lg border border-divider bg-surface px-3 py-2.5 text-left text-sm text-fg-subtle transition-colors hover:border-outline"
              >
                <Avatar name={user.profile.display_name || user.full_name} className="size-7 text-xs" />
                Reply to {displayName(sender)}…
              </button>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button variant="outlined" onClick={() => respond('reply')}>
                  <Reply className="size-4" aria-hidden /> Reply
                </Button>
                {manyRecipients && (
                  <Button variant="outlined" onClick={() => respond('replyAll')}>
                    <ReplyAll className="size-4" aria-hidden /> Reply all
                  </Button>
                )}
                <Button variant="outlined" onClick={() => respond('forward')}>
                  <Forward className="size-4" aria-hidden /> Forward
                </Button>
              </div>
            </section>
          </div>
        </div>
      </article>
    </>
  )
}

/** Icon and tint for an attachment card, from its type. */
function fileKind(name: string, type: string): { icon: LucideIcon; tint: string } {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (type.startsWith('image/')) return { icon: FileImage, tint: HUES.teal }
  if (type === 'application/pdf' || ext === 'pdf') return { icon: FileText, tint: HUES.tomato }
  if (/^(xlsx?|csv|ods)$/.test(ext)) return { icon: FileSpreadsheet, tint: HUES.olive }
  if (/^(zip|rar|7z|gz|tar)$/.test(ext)) return { icon: FileArchive, tint: HUES.amber }
  if (type.startsWith('audio/') || type.startsWith('video/')) return { icon: FileVideo, tint: HUES.plum }
  return { icon: File, tint: HUES.indigo }
}
