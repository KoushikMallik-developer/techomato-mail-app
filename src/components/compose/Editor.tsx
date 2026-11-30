import { Bold, Italic, Link2, List, ListOrdered, Quote, RemoveFormatting, Underline } from 'lucide-react'
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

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
  {
    label: 'Insert link',
    icon: Link2,
    run: () => {
      const url = window.prompt('Web address (URL)')?.trim()
      if (!url) return
      // Only web and mail links: a javascript: URL would be stripped by the server anyway.
      const safe = /^(https?:|mailto:)/i.test(url) ? url : `https://${url}`
      exec('createLink', safe)
    },
  },
  { label: 'Remove formatting', icon: RemoveFormatting, run: () => exec('removeFormat') },
]

/** Plain contentEditable rich text. The API sanitises whatever it produces before it is sent or saved. */
export const Editor = forwardRef<EditorHandle, Props>(function Editor({ initialHtml, onChange, label, autoFocus }, ref) {
  const el = useRef<HTMLDivElement>(null)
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
        className="tmail-editor min-h-[160px] flex-1 overflow-y-auto px-4 py-3 text-sm leading-relaxed text-fg outline-none"
      />
      <div role="toolbar" aria-label="Formatting options" className="mx-3 mb-1 flex flex-wrap items-center gap-0.5 rounded-full bg-surface-3 px-2 py-0.5">
        {TOOLS.map(({ label: l, icon: Icon, run }) => (
          <button
            key={l}
            type="button"
            title={l}
            aria-label={l}
            onMouseDown={(e) => e.preventDefault()} // keep the selection in the editor
            onClick={() => {
              run()
              if (el.current) onChange(el.current.innerHTML)
            }}
            className="inline-flex size-8 items-center justify-center rounded text-fg-muted hover:bg-hover"
          >
            <Icon className="size-4" />
          </button>
        ))}
      </div>
    </div>
  )
})
