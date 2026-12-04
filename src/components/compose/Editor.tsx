import { Bold, Italic, Link2, List, ListOrdered, Quote, RemoveFormatting, Underline } from 'lucide-react'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { TextField } from '@/components/ui/TextField'

interface Props {
  initialHtml: string
  onChange: (html: string) => void
  label: string
  autoFocus?: boolean
}

export interface EditorHandle {
  focus: () => void
}

// shortcut: document.execCommand is deprecated but still the only no-dependency rich-text API that every
// browser supports; swap in a library (e.g. Tiptap) if the toolbar ever needs more than basic formatting.
const exec = (command: string, value?: string) => document.execCommand(command, false, value)

const TOOLS = [
  { label: 'Bold (Ctrl+B)', icon: Bold, run: () => exec('bold') },
  { label: 'Italic (Ctrl+I)', icon: Italic, run: () => exec('italic') },
  { label: 'Underline (Ctrl+U)', icon: Underline, run: () => exec('underline') },
  { label: 'Numbered list', icon: ListOrdered, run: () => exec('insertOrderedList') },
  { label: 'Bulleted list', icon: List, run: () => exec('insertUnorderedList') },
  { label: 'Quote', icon: Quote, run: () => exec('formatBlock', 'blockquote') },
  { label: 'Insert link', icon: Link2, run: null }, // opens the link dialog
  { label: 'Remove formatting', icon: RemoveFormatting, run: () => exec('removeFormat') },
]

/** A web or mail address as a safe href, or null. Bare "example.com" becomes https://example.com. */
export function linkHref(input: string): string | null {
  const text = input.trim()
  if (!text) return null
  // Only web and mail links: a javascript: URL would be stripped by the server anyway.
  const href = /^(https?:|mailto:)/i.test(text) ? text : /^[^\s:/]+@[^\s@]+\.[^\s@]+$/.test(text) ? `mailto:${text}` : `https://${text}`
  try {
    const url = new URL(href)
    if (url.protocol === 'mailto:') return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(decodeURIComponent(url.pathname)) ? href : null
    return /\./.test(url.hostname) || url.hostname === 'localhost' ? href : null
  } catch {
    return null
  }
}

// The content is mail HTML we don't write, so it is styled from the editor with [&_tag] variants:
// Tailwind's reset strips list and quote styling, which mail needs back. In dark mode, pasted signatures and
// quoted mail keep their inline colours for white paper; on screen they follow the theme instead (! beats
// inline styles), while the HTML that is sent keeps its colours.
const EDITOR = [
  'min-h-[160px] flex-1 overflow-y-auto px-4 py-3 text-sm leading-relaxed text-fg outline-none',
  '[&_ul]:list-disc [&_ul]:pl-[2em] [&_ol]:list-decimal [&_ol]:pl-[2em] [&_img]:h-auto [&_img]:max-w-full',
  '[&_blockquote]:ml-[0.8ex] [&_blockquote]:border-l [&_blockquote]:border-divider [&_blockquote]:pl-[1ex]',
  '[&_a]:text-primary [&_a]:underline [&_.email-quote]:text-fg-muted [&_.email-signature]:text-fg-muted',
  'dark:[&_*]:bg-transparent! dark:[&_*]:text-inherit! dark:[&_a]:text-primary!',
].join(' ')

/** Plain contentEditable rich text. The API sanitises whatever it produces before it is sent or saved. */
export const Editor = forwardRef<EditorHandle, Props>(function Editor({ initialHtml, onChange, label, autoFocus }, ref) {
  const el = useRef<HTMLDivElement>(null)
  const saved = useRef<Range | null>(null) // the selection to link, kept while the dialog has focus
  const [link, setLink] = useState<{ url: string; error?: string } | null>(null)
  useImperativeHandle(ref, () => ({ focus: () => el.current?.focus() }))
  useEffect(() => {
    if (!el.current) return
    el.current.innerHTML = initialHtml // set once: re-rendering contentEditable from state loses the caret
    if (autoFocus) {
      el.current.focus()
      const range = document.createRange()
      range.setStart(el.current, 0) // caret above the signature / quoted text, like Gmail
      range.collapse(true)
      window.getSelection()?.removeAllRanges()
      window.getSelection()?.addRange(range)
    }
  }, [])

  const openLink = () => {
    const sel = window.getSelection()
    const range = sel?.rangeCount ? sel.getRangeAt(0) : null
    saved.current = range && el.current?.contains(range.commonAncestorContainer) ? range.cloneRange() : null
    const picked = saved.current?.toString().trim() ?? ''
    setLink({ url: linkHref(picked) ? picked : '' })
  }

  const insertLink = (e: FormEvent) => {
    e.preventDefault()
    const href = linkHref(link?.url ?? '')
    if (!href) return setLink({ url: link?.url ?? '', error: 'Enter a web address like example.com, or an email address.' })
    setLink(null)
    const box = el.current
    if (!box) return
    box.focus()
    const range = saved.current ?? document.createRange()
    if (!saved.current) {
      range.selectNodeContents(box)
      range.collapse(false) // no selection: add the link at the end
    }
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
    if (range.collapsed) {
      // Nothing selected: the address itself becomes the link text.
      const a = document.createElement('a')
      a.href = href
      a.textContent = (link?.url ?? '').trim()
      range.insertNode(a)
      range.setStartAfter(a)
      range.collapse(true)
      sel?.removeAllRanges()
      sel?.addRange(range)
    } else {
      exec('createLink', href)
    }
    onChange(box.innerHTML)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={el}
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => onChange(e.currentTarget.innerHTML)}
        className={EDITOR}
      />
      <Dialog
        open={!!link}
        title="Insert link"
        onClose={() => setLink(null)}
        actions={
          <>
            <Button variant="text" onClick={() => setLink(null)}>
              Cancel
            </Button>
            <Button type="submit" form="email-link-form">
              Insert
            </Button>
          </>
        }
      >
        <form id="email-link-form" noValidate onSubmit={insertLink}>
          <TextField
            label="Web address or email"
            autoFocus
            value={link?.url ?? ''}
            error={link?.error}
            onChange={(e) => setLink({ url: e.target.value })}
          />
        </form>
      </Dialog>
      <div role="toolbar" aria-label="Formatting options" className="mx-3 mb-1 flex items-center gap-0.5 rounded-full bg-surface-3 px-2 py-0.5 pointer-coarse:mx-2 pointer-coarse:px-1">
        {TOOLS.map(({ label: l, icon: Icon, run }) => (
          <button
            key={l}
            type="button"
            title={l}
            aria-label={l}
            onMouseDown={(e) => e.preventDefault()} // keep the selection in the editor
            onClick={() => {
              if (!run) return openLink()
              run()
              if (el.current) onChange(el.current.innerHTML)
            }}
            className="inline-flex size-8 min-w-0 items-center justify-center rounded text-fg-muted hover:bg-hover pointer-coarse:size-11"
          >
            <Icon className="size-4" />
          </button>
        ))}
      </div>
    </div>
  )
})
