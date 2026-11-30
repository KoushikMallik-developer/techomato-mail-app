import { Archive, ArrowLeft, Download, FileText, Forward, ImageOff, Inbox, Mail, Paperclip, Reply, ReplyAll, ShieldAlert, Star, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { MessageFrame } from '@/components/mail/MessageFrame'
import { Avatar } from '@/components/ui/Avatar'
import { Button, IconButton } from '@/components/ui/Button'
import { openCompose } from '@/features/compose/composeSlice'
import { draftInit, replyInit, type ReplyMode } from '@/features/compose/quote'
import type { CurrentFolder } from '@/features/mail/folders'
import { displayName, fileSize, fullDate } from '@/features/mail/format'
import { type Address, attachmentUrl, type Folder, useMessageQuery } from '@/features/mail/mailApi'
import { useCurrentFolder, useMessageActions } from '@/features/mail/useMail'
import { CenteredMessage, Spinner } from './MailboxPage'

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
  const actions = useMessageActions(folder, folders)
  const [images, setImages] = useState(false)
  const location = useLocation()
  const back = () => navigate((location.state as { back?: string } | null)?.back ?? folder.path)
  const then = (action: (uids: number[]) => Promise<boolean>) => async () => {
    if (await action([uid])) back()
  }

  const toolbar = (
    <div className="flex h-12 shrink-0 items-center gap-1 px-2 sm:px-4" role="toolbar" aria-label="Message actions">
      <IconButton label={`Back to ${folder.label}`} onClick={back}>
        <ArrowLeft className="size-5" />
      </IconButton>
      {m && (
        <>
          {actions.canArchive && (
            <IconButton label="Archive" onClick={then(actions.archive)}>
              <Archive className="size-[18px]" />
            </IconButton>
          )}
          {actions.canSpam && (
            <IconButton label="Report spam" onClick={then(actions.spam)}>
              <ShieldAlert className="size-[18px]" />
            </IconButton>
          )}
          {actions.canMoveToInbox && (
            <IconButton label={folder.role === 'junk' ? 'Not spam' : 'Move to Inbox'} onClick={then(actions.moveToInbox)}>
              <Inbox className="size-[18px]" />
            </IconButton>
          )}
          <IconButton label={actions.deleteForever ? 'Delete forever' : 'Delete'} onClick={then(actions.remove)}>
            <Trash2 className="size-[18px]" />
          </IconButton>
          <IconButton
            label="Mark as unread"
            onClick={async () => {
              await actions.setSeen([uid], false)
              back()
            }}
          >
            <Mail className="size-[18px]" />
          </IconButton>
        </>
      )}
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
  const me = user.email.toLowerCase()
  const respond = (mode: ReplyMode) => dispatch(openCompose(replyInit(m, mode, me, user.profile.timezone, user.profile.signature_html)))
  const manyRecipients = [...m.to, ...m.cc].filter((a) => a.email.toLowerCase() !== me).length > 1
  return (
    <>
      {toolbar}
      <article className="min-h-0 flex-1 overflow-y-auto pb-10" aria-labelledby="message-subject">
        <div className="flex items-start gap-3 py-3 pl-4 pr-3 sm:pl-[72px] sm:pr-6">
          <h1 id="message-subject" className="flex-1 break-words text-[22px] leading-7 text-fg">
            {m.subject || '(no subject)'}
            <span className="ml-2 inline-block translate-y-[-3px] rounded bg-surface-2 px-1.5 py-px align-middle text-xs text-fg-muted">{folder.label}</span>
          </h1>
        </div>

        <div className="flex items-start gap-3 px-4 sm:px-6">
          <Avatar name={displayName(sender)} className="size-10 text-lg" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-1">
              <span className="text-sm font-bold text-fg">{displayName(sender)}</span>
              {sender?.name && sender.email && <span className="truncate text-xs text-fg-muted">&lt;{sender.email}&gt;</span>}
            </div>
            <p className="truncate text-xs text-fg-muted">
              to {recipients(m.to, me) || 'undisclosed recipients'}
              {m.cc.length > 0 && <>, cc {recipients(m.cc, me)}</>}
            </p>
          </div>
          <span className="hidden shrink-0 pt-0.5 text-xs text-fg-muted sm:inline">{fullDate(m.date, user.profile.timezone)}</span>
          <IconButton label={m.flagged ? 'Starred' : 'Not starred'} aria-pressed={m.flagged} onClick={() => actions.setFlagged([uid], !m.flagged)} className="-mt-2">
            <Star className={`size-5 ${m.flagged ? 'fill-[#f4b400] text-[#f4b400]' : ''}`} />
          </IconButton>
          <IconButton label="Reply" onClick={() => respond('reply')} className="-mt-2">
            <Reply className="size-5" />
          </IconButton>
        </div>

        <div className="mt-4 px-4 sm:pl-[72px] sm:pr-6">
          {m.has_remote_content && !images && (
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-surface-2 px-4 py-2.5 text-sm text-fg">
              <ImageOff className="size-4 shrink-0 text-fg-muted" aria-hidden />
              <span>Images in this message are hidden to protect your privacy.</span>
              <button type="button" className="font-medium text-primary hover:underline" onClick={() => setImages(true)}>
                Display images below
              </button>
            </div>
          )}
          <MessageFrame html={m.html} showImages={images} />

          {m.attachments.length > 0 && (
            <section className="mt-6 border-t border-divider pt-4" aria-label="Attachments">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-fg">
                <Paperclip className="size-4" aria-hidden />
                {m.attachments.length === 1 ? 'One attachment' : `${m.attachments.length} attachments`}
              </h2>
              <ul className="flex flex-wrap gap-3">
                {m.attachments.map((a) => (
                  <li key={a.index}>
                    <a
                      href={attachmentUrl(folder.name, uid, a.index)}
                      download={a.filename}
                      className="group flex w-[200px] items-center gap-3 rounded-lg border border-divider px-3 py-2.5 hover:bg-hover"
                    >
                      <FileText className="size-6 shrink-0 text-error" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-fg">{a.filename}</span>
                        <span className="block text-xs text-fg-muted">{fileSize(a.size)}</span>
                      </span>
                      <Download className="size-4 shrink-0 text-fg-muted group-hover:text-fg" aria-label="Download" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="outlined" className="text-fg" onClick={() => respond('reply')}>
              <Reply className="size-4" aria-hidden /> Reply
            </Button>
            {manyRecipients && (
              <Button variant="outlined" className="text-fg" onClick={() => respond('replyAll')}>
                <ReplyAll className="size-4" aria-hidden /> Reply all
              </Button>
            )}
            <Button variant="outlined" className="text-fg" onClick={() => respond('forward')}>
              <Forward className="size-4" aria-hidden /> Forward
            </Button>
          </div>
        </div>
      </article>
    </>
  )
}
