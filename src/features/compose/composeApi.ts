import { api } from '@/lib/api'
import type { ComposeAttachment, ComposeWindow, MessageRef } from './composeSlice'

export interface Outgoing {
  id: string
  status: 'queued' | 'accepted' | 'failed' | 'cancelled'
  subject: string
  recipients: string[]
  error: string | null
  send_after: string
  sent_at: string | null
  created_at: string
}

/** Attachments in the order the API puts them in the MIME message: uploads first, then referenced parts. */
export function attachmentOrder(attachments: ComposeAttachment[]) {
  const done = attachments.filter((a) => a.status === 'done')
  return [...done.filter((a) => a.uploadId), ...done.filter((a) => !a.uploadId && a.ref)]
}

export function composeBody(w: ComposeWindow) {
  const ordered = attachmentOrder(w.attachments)
  return {
    to: w.to,
    cc: w.cc,
    bcc: w.bcc,
    subject: w.subject,
    html: w.html,
    uploads: ordered.filter((a) => a.uploadId).map((a) => a.uploadId!),
    forward_attachments: ordered.filter((a) => !a.uploadId).map((a) => a.ref!),
    in_reply_to: w.inReplyTo,
    references: w.references,
    reply_ref: w.replyRef,
    draft_ref: w.draftRef,
  }
}

export const composeApi = {
  upload: (file: File, onProgress?: (fraction: number) => void) =>
    api
      .post<{ id: string; filename: string; content_type: string; size: number }>('/mail/attachments', file, {
        params: { filename: file.name },
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
        timeout: 0,
        onUploadProgress: (e) => e.total && onProgress?.(e.loaded / e.total),
      })
      .then((r) => r.data),
  saveDraft: (w: ComposeWindow) => api.post<MessageRef & { uid: number | null }>('/mail/drafts', composeBody(w)).then((r) => r.data),
  discardDraft: (ref: MessageRef) => api.delete(`/mail/drafts/${ref.uid}`, { params: { folder: ref.folder } }),
  send: (w: ComposeWindow) => api.post<Outgoing>('/mail/send', composeBody(w)).then((r) => r.data),
  cancel: (id: string) => api.post<Outgoing>(`/mail/outbox/${id}/cancel`).then((r) => r.data),
}
