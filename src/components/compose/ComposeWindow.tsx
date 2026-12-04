import { Loader2, Maximize2, Minimize2, Minus, Paperclip, Trash2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useStore } from 'react-redux'
import { useAppDispatch, type RootState } from '@/app/store'
import { Button, IconButton } from '@/components/ui/Button'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { composeApi, attachmentOrder } from '@/features/compose/composeApi'
import {
  closeCompose,
  type ComposeAttachment,
  type ComposeWindow as ComposeState,
  draftSaved,
  editCompose,
  openCompose,
  setComposeUi,
  updateAttachment,
} from '@/features/compose/composeSlice'
import { fileSize } from '@/features/mail/format'
import { mailApi, useLimitsQuery } from '@/features/mail/mailApi'
import { actionToast, dismissToast, showToast } from '@/features/ui/toastSlice'
import { errorCode, errorMessage } from '@/lib/api'
import { Editor, type EditorHandle } from './Editor'
import { isValidEmail, RecipientInput } from './RecipientInput'

const AUTOSAVE_MS = 2000
const hasContent = (w: ComposeState) =>
  w.to.length + w.cc.length + w.bcc.length + w.attachments.length > 0 || !!w.subject.trim() || !!w.html.replace(/<[^>]*>|&nbsp;|\s/g, '')

/** Everything needed to reopen a window after Undo or a failed send. */
const snapshot = ({ key: _k, revision: _r, saveState: _s, ...rest }: ComposeState) => rest
/** A window brought back this way counts as unsaved, so it autosaves and can't be closed away. */
const reopened = (w: ComposeState) => ({ ...snapshot(w), revision: 1 })

export function ComposeWindow({ w }: { w: ComposeState }) {
  const dispatch = useAppDispatch()
  const { ask, dialog } = useConfirm()
  const store = useStore<RootState>()
  const { data: limits } = useLimitsQuery()
  const editor = useRef<EditorHandle>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const savedRevision = useRef(0)
  const saving = useRef<Promise<void>>(Promise.resolve())
  const finished = useRef(false) // sent or discarded: never save again
  const [sending, setSending] = useState(false)
  const latest = () => store.getState().compose.find((x) => x.key === w.key)
  const edit = (changes: Partial<ComposeState>) => dispatch(editCompose({ key: w.key, changes }))
  const ui = (changes: Parameters<typeof setComposeUi>[0]['changes']) => dispatch(setComposeUi({ key: w.key, changes }))

  /** Saves the newest state to Drafts. Saves are chained, so a draft is never replaced out of order. */
  const save = (force = false) => {
    saving.current = saving.current.then(async () => {
      const cur = latest()
      if (!cur || finished.current) return
      if (!force && cur.revision === savedRevision.current) return
      if (!hasContent(cur) || cur.attachments.some((a) => a.status === 'uploading')) return
      ui({ saveState: 'saving' })
      try {
        const r = await composeApi.saveDraft(cur)
        savedRevision.current = cur.revision
        if (r.uid) dispatch(draftSaved({ key: w.key, draftRef: { folder: r.folder, uid: r.uid }, order: attachmentOrder(cur.attachments).map((a) => a.key) }))
        ui({ saveState: 'saved' })
        dispatch(mailApi.util.invalidateTags(['Folders', 'List']))
      } catch {
        ui({ saveState: 'error' })
      }
    })
    return saving.current
  }

  useEffect(() => {
    if (!w.revision) return
    const t = setTimeout(() => void save(), AUTOSAVE_MS)
    return () => clearTimeout(t)
  }, [w.revision])

  // Removed without Send/Discard/Close (pushed out by a newer window): keep the work as a draft.
  const lastSeen = useRef(w)
  lastSeen.current = w
  useEffect(
    () => () => {
      const cur = lastSeen.current
      if (finished.current || cur.revision === savedRevision.current || !hasContent(cur)) return
      saving.current = saving.current
        .then(async () => {
          const r = await composeApi.saveDraft(cur)
          // Still open (only taken off screen): the next save must replace this copy, not add another.
          if (r.uid) dispatch(draftSaved({ key: w.key, draftRef: { folder: r.folder, uid: r.uid }, order: attachmentOrder(cur.attachments).map((a) => a.key) }))
        })
        .catch(() => {
          if (latest() || store.getState().auth.status !== 'authenticated') return
          dispatch(actionToast("Couldn't save an older draft.", 'Reopen', () => dispatch(openCompose(reopened(cur))), 30_000))
        })
    },
    [],
  )

  const unsaved = () => {
    const cur = latest()
    return !!cur && !finished.current && cur.revision !== savedRevision.current && hasContent(cur)
  }

  // Autosave waits a moment after typing; until it has succeeded, leaving the page would lose the words.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (unsaved()) e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  const close = async () => {
    const changed = unsaved()
    await save()
    await save() // again if more was typed during the first; nothing to do otherwise
    if (unsaved()) {
      const uploading = latest()?.attachments.some((a) => a.status === 'uploading')
      ui({ minimized: false })
      dispatch(
        uploading
          ? showToast('Please wait until your attachments finish uploading.')
          : showToast("Couldn't save your draft, so this message is still open. Try again, or discard it.", 'error'),
      )
      return
    }
    if (changed) dispatch(showToast('Draft saved.'))
    finished.current = true
    dispatch(closeCompose(w.key))
  }

  const discard = async () => {
    finished.current = true
    await saving.current
    const ref = latest()?.draftRef
    dispatch(closeCompose(w.key))
    if (ref) {
      await composeApi.discardDraft(ref).catch(() => undefined)
      dispatch(mailApi.util.invalidateTags(['Folders', 'List']))
    }
    dispatch(showToast('Draft discarded.'))
  }

  const send = async () => {
    const all = [...w.to, ...w.cc, ...w.bcc]
    const bad = all.find((a) => !isValidEmail(a.email))
    if (!all.length) return dispatch(showToast('Please specify at least one recipient.', 'error'))
    if (bad) return dispatch(showToast(`The address “${bad.email}” was not recognized. Please make sure that all addresses are properly formed.`, 'error'))
    if (w.attachments.some((a) => a.status === 'uploading')) return dispatch(showToast('Please wait until your attachments finish uploading.'))
    if (
      !w.subject.trim() &&
      !hasContent({ ...w, to: [], cc: [], bcc: [] }) &&
      !(await ask({ title: 'Send without a subject?', body: 'This message has no subject and no text in the body.', confirm: 'Send anyway' }))
    )
      return
    setSending(true)
    finished.current = true
    // The window closes before the server has the message: say so, and warn if the page is left meanwhile.
    const hold = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', hold)
    const note = showToast('Sending…', 'default', { duration: 0 })
    await saving.current // the draft_ref sent must be the newest saved copy
    const cur = latest() ?? w
    dispatch(closeCompose(w.key))
    dispatch(note)
    try {
      const out = await composeApi.send(cur)
      const undo = async () => {
        try {
          await composeApi.cancel(out.id)
          dispatch(openCompose(reopened(cur)))
          dispatch(showToast('Sending undone.'))
        } catch (e) {
          dispatch(showToast(errorCode(e) === 'already_sent' ? 'Too late to undo: your message was already sent.' : errorMessage(e), 'error'))
        }
        dispatch(mailApi.util.invalidateTags(['Limits']))
      }
      const seconds = limits?.undo_seconds ?? 5
      dispatch(seconds > 0 ? actionToast('Message sent.', 'Undo', undo, seconds * 1000) : showToast('Message sent.'))
      dispatch(mailApi.util.invalidateTags(['Limits', 'Contacts']))
    } catch (e) {
      dispatch(openCompose(reopened(cur)))
      dispatch(showToast(errorMessage(e), 'error'))
    } finally {
      window.removeEventListener('beforeunload', hold)
      dispatch(dismissToast(note.payload.id))
    }
  }

  const attach = (files: FileList | File[]) => {
    const max = (limits?.max_message_size_mb ?? 25) * 1024 * 1024
    for (const file of Array.from(files)) {
      if (file.size > max) {
        dispatch(showToast(`“${file.name}” is larger than ${limits?.max_message_size_mb ?? 25} MB.`, 'error'))
        continue
      }
      const key = `u${Date.now()}-${Math.random().toString(36).slice(2)}`
      const item: ComposeAttachment = { key, filename: file.name, size: file.size, status: 'uploading' }
      edit({ attachments: [...(latest()?.attachments ?? []), item] })
      composeApi.upload(file).then(
        (r) => {
          dispatch(updateAttachment({ key: w.key, attachmentKey: key, changes: { status: 'done', uploadId: r.id, filename: r.filename, size: r.size } }))
          edit({}) // the draft should now include it
        },
        (e) => {
          edit({ attachments: (latest()?.attachments ?? []).filter((a) => a.key !== key) })
          dispatch(showToast(errorMessage(e), 'error'))
        },
      )
    }
  }

  const title = w.subject.trim() || 'New Message'
  const header = (
    <div
      className="flex h-10 shrink-0 cursor-pointer items-center gap-1 bg-shell pl-4 pr-1 text-on-shell [&_button]:text-on-shell-muted [&_button:hover]:bg-shell-field-hover [&_button:hover]:text-on-shell"
      onClick={() => ui({ minimized: !w.minimized, maximized: false })}
    >
      <h2 className="flex-1 truncate text-sm font-semibold">{title}</h2>
      <div className="flex" onClick={(e) => e.stopPropagation()}>
        <IconButton label={w.minimized ? 'Expand' : 'Minimize'} className="size-8" onClick={() => ui({ minimized: !w.minimized, maximized: false })}>
          <Minus className="size-4" />
        </IconButton>
        <IconButton label={w.maximized ? 'Exit full screen' : 'Full screen'} className="hidden size-8 sm:inline-flex" onClick={() => ui({ maximized: !w.maximized, minimized: false })}>
          {w.maximized ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </IconButton>
        <IconButton label="Save & close" className="size-8" onClick={close}>
          <X className="size-4" />
        </IconButton>
      </div>
    </div>
  )

  if (w.minimized) {
    return (
      <section aria-label={title} className="w-[280px] self-end overflow-hidden rounded-t-xl bg-surface shadow-float ring-1 ring-black/5 dark:ring-divider">
        {header}
      </section>
    )
  }

  const frame = w.maximized
    ? 'fixed inset-0 z-50 m-auto h-[90vh] w-[min(1100px,92vw)] rounded-xl'
    : 'fixed inset-0 z-50 sm:static sm:h-[min(620px,calc(100vh-88px))] sm:w-[560px] sm:rounded-t-xl'
  return (
    <>
      {dialog}
      {w.maximized && <div className="fixed inset-0 z-40 bg-scrim" onClick={() => ui({ maximized: false })} />}
      <section
        aria-label={title}
        className={`flex flex-col overflow-hidden bg-surface shadow-overlay ring-1 ring-black/5 dark:ring-divider ${frame}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault()
            void send()
          }
          if (e.key === 'Escape') void close()
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          if (!e.dataTransfer.files.length) return
          e.preventDefault()
          attach(e.dataTransfer.files)
        }}
      >
        {header}
        <RecipientInput
          label="To"
          value={w.to}
          onChange={(to) => edit({ to })}
          autoFocus={!w.to.length && !w.draftRef}
          trailing={
            <span className="flex shrink-0 gap-2 text-sm text-fg-muted">
              {!w.showCc && (
                <button type="button" className="min-h-6 min-w-6 px-0.5 hover:underline pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={() => ui({ showCc: true })}>
                  Cc
                </button>
              )}
              {!w.showBcc && (
                <button type="button" className="min-h-6 min-w-6 px-0.5 hover:underline pointer-coarse:min-h-11 pointer-coarse:min-w-11" onClick={() => ui({ showBcc: true })}>
                  Bcc
                </button>
              )}
            </span>
          }
        />
        {w.showCc && <RecipientInput label="Cc" value={w.cc} onChange={(cc) => edit({ cc })} />}
        {w.showBcc && <RecipientInput label="Bcc" value={w.bcc} onChange={(bcc) => edit({ bcc })} />}
        <input
          aria-label="Subject"
          placeholder="Subject"
          value={w.subject}
          maxLength={255}
          onChange={(e) => edit({ subject: e.target.value.replace(/[\r\n]/g, ' ') })}
          className="h-10 shrink-0 border-b border-divider bg-transparent px-4 text-sm text-fg outline-none placeholder:text-fg-muted focus:border-primary"
        />
        <Editor ref={editor} label="Message Body" initialHtml={w.html} autoFocus={!!w.to.length} onChange={(html) => edit({ html })} />

        {w.attachments.length > 0 && (
          <ul aria-label="Attachments" className="mx-4 mb-2 flex max-h-28 shrink-0 flex-col gap-1 overflow-y-auto">
            {w.attachments.map((a) => (
              <li key={a.key} className="flex h-9 items-center gap-2 rounded-lg border border-divider bg-surface-3 pl-3 pr-1 text-sm">
                {a.status === 'uploading' && <Loader2 className="size-4 animate-spin text-primary" aria-label="Uploading" />}
                <span className="truncate font-medium text-primary">{a.filename}</span>
                <span className="text-xs text-fg-muted">({fileSize(a.size)})</span>
                <IconButton label={`Remove ${a.filename}`} className="ml-auto size-7 pointer-coarse:size-10" onClick={() => edit({ attachments: w.attachments.filter((x) => x.key !== a.key) })}>
                  <X className="size-4" />
                </IconButton>
              </li>
            ))}
          </ul>
        )}

        <div className="flex h-14 shrink-0 items-center gap-1 border-t border-divider px-3">
          <Button onClick={() => void send()} disabled={sending} className="px-5">
            Send
          </Button>
          <IconButton label="Attach files" onClick={() => fileInput.current?.click()}>
            <Paperclip className="size-5" />
          </IconButton>
          <input ref={fileInput} type="file" multiple hidden onChange={(e) => (e.target.files && attach(e.target.files), (e.target.value = ''))} />
          <span className="ml-2 text-xs text-fg-muted" aria-live="polite">
            {w.saveState === 'saving' ? 'Saving…' : w.saveState === 'saved' ? 'Draft saved' : w.saveState === 'error' ? "Couldn't save draft" : ''}
          </span>
          <IconButton label="Discard draft" className="ml-auto" onClick={() => void discard()}>
            <Trash2 className="size-5" />
          </IconButton>
        </div>
      </section>
    </>
  )
}
