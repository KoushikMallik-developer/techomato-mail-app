import type { Address, MessageDetail } from '@/features/mail/mailApi'
import { fullDate } from '@/features/mail/format'
import type { ComposeInit } from './composeSlice'

export type ReplyMode = 'reply' | 'replyAll' | 'forward'

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const who = (a: Address | undefined) => (a ? (a.name ? `${esc(a.name)} &lt;${esc(a.email)}&gt;` : esc(a.email)) : '')

/**
 * Quoted mail goes into our own page (the editor), not a sandbox: drop anything that could act on it.
 * Web images stay only when `keepImages` says the user is already seeing them; otherwise opening the editor would load trackers.
 */
export function safeQuote(html: string, keepImages = false): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script, style, link, meta, iframe, object, embed, form, base').forEach((el) => el.remove())
  const allowed = keepImages ? /^(data|cid|https?):/i : /^(data|cid):/i
  doc.querySelectorAll('img').forEach((img) => {
    if (!allowed.test(img.getAttribute('src') ?? '')) img.remove()
  })
  doc.querySelectorAll('*').forEach((el) => {
    for (const attr of [...el.attributes]) if (/^on/i.test(attr.name)) el.removeAttribute(attr.name)
  })
  return doc.body.innerHTML
}

export const signatureHtml = (signature: string | null | undefined) =>
  signature ? `<br><br><div class="email-signature">-- <br>${signature}</div>` : ''

const prefixed = (subject: string, prefix: 'Re' | 'Fwd') =>
  new RegExp(`^${prefix}:`, 'i').test(subject.trim()) ? subject : `${prefix}: ${subject}`

const notMe = (me: string) => (a: Address) => a.email.toLowerCase() !== me

function uniq(list: Address[]) {
  const seen = new Set<string>()
  return list.filter((a) => !seen.has(a.email.toLowerCase()) && seen.add(a.email.toLowerCase()))
}

/** Gmail's reply/forward composition rules. */
export function replyInit(m: MessageDetail, mode: ReplyMode, me: string, timeZone: string, signature: string | null, keepImages = false): ComposeInit {
  me = me.toLowerCase()
  const sender = m.from[0]
  const date = fullDate(m.date, timeZone)
  const body = safeQuote(m.html, keepImages)
  if (mode === 'forward') {
    const header = [
      '---------- Forwarded message ---------',
      `From: <b>${who(sender)}</b>`,
      `Date: ${esc(date)}`,
      `Subject: ${esc(m.subject)}`,
      `To: ${m.to.map(who).join(', ')}`,
      ...(m.cc.length ? [`Cc: ${m.cc.map(who).join(', ')}`] : []),
    ].join('<br>')
    return {
      subject: prefixed(m.subject, 'Fwd'),
      html: `<br>${signatureHtml(signature)}<br><div class="email-quote">${header}<br><br>${body}</div>`,
      attachments: m.attachments.map((a) => ({
        key: `f${m.uid}-${a.index}`,
        filename: a.filename,
        size: a.size,
        status: 'done' as const,
        ref: { folder: m.folder, uid: m.uid, index: a.index },
      })),
    }
  }
  const fromMe = sender?.email.toLowerCase() === me
  // Replying to your own sent message goes to its recipients, like Gmail.
  const primary = fromMe ? m.to : m.reply_to.length ? m.reply_to : m.from
  const to = uniq(mode === 'replyAll' && !fromMe ? [...primary, ...m.to.filter(notMe(me))] : primary)
  const cc = mode === 'replyAll' ? uniq(m.cc.filter(notMe(me))).filter((a) => !to.some((t) => t.email.toLowerCase() === a.email.toLowerCase())) : []
  return {
    to,
    cc,
    subject: prefixed(m.subject, 'Re'),
    html:
      `<br>${signatureHtml(signature)}<br><div class="email-quote">On ${esc(date)}, ${who(sender)} wrote:<br>` +
      `<blockquote style="margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex">${body}</blockquote></div>`,
    inReplyTo: m.message_id || null,
    references: m.references || null,
    replyRef: { folder: m.folder, uid: m.uid },
  }
}

/** Re-opening a saved draft: its attachments become references to the draft's own parts. */
export function draftInit(m: MessageDetail): ComposeInit {
  return {
    to: m.to,
    cc: m.cc,
    bcc: m.bcc,
    subject: m.subject,
    html: safeQuote(m.html, true), // my own draft: dropping its images here would delete them on the next save
    draftRef: { folder: m.folder, uid: m.uid },
    attachments: m.attachments.map((a) => ({
      key: `d${m.uid}-${a.index}`,
      filename: a.filename,
      size: a.size,
      status: 'done' as const,
      ref: { folder: m.folder, uid: m.uid, index: a.index },
    })),
  }
}
