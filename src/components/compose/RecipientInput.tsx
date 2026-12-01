import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Avatar } from '@/components/ui/Avatar'
import { type Address, useContactsQuery } from '@/features/mail/mailApi'

const EMAIL = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]+$/

/** "Ann <ann@x.org>, bob@y.org" → addresses; anything unparseable comes back as `rest`.
 * shortcut: a quoted display name containing a comma ("Lee, C" <c@z.org>) is split; use a real RFC 5322
 * parser if users paste such lists. */
export function parseAddresses(text: string): { parsed: Address[]; rest: string } {
  const parsed: Address[] = []
  const rest: string[] = []
  for (const part of text.split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean)) {
    const m = part.match(/^"?([^"<]*?)"?\s*<([^>]+)>$/)
    const name = m ? m[1].trim() : ''
    const email = (m ? m[2] : part).trim()
    if (EMAIL.test(email)) parsed.push({ name, email })
    else rest.push(part)
  }
  return { parsed, rest: rest.join(', ') }
}

export const isValidEmail = (email: string) => EMAIL.test(email)

interface Props {
  label: string
  value: Address[]
  onChange: (next: Address[]) => void
  autoFocus?: boolean
  trailing?: React.ReactNode
}

/** Gmail's recipient field: chips, paste of many addresses, and contact suggestions as you type. */
export function RecipientInput({ label, value, onChange, autoFocus, trailing }: Props) {
  const [text, setText] = useState('')
  const [active, setActive] = useState(0)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const listId = useId()
  const q = text.trim()
  const { data: contacts = [] } = useContactsQuery({ q, limit: 6 }, { skip: q.length < 1 })
  const suggestions = focused && q ? contacts.filter((c) => !value.some((v) => v.email.toLowerCase() === c.email)) : []
  useEffect(() => setActive(0), [q])

  const add = (list: Address[]) => {
    const seen = new Set(value.map((v) => v.email.toLowerCase()))
    onChange([...value, ...list.filter((a) => !seen.has(a.email.toLowerCase()) && seen.add(a.email.toLowerCase()))])
  }
  const commit = () => {
    if (!q) return
    const { parsed, rest } = parseAddresses(text)
    // Gmail keeps invalid input as a red chip so nothing typed is silently lost.
    add([...parsed, ...(rest ? [{ name: '', email: rest }] : [])])
    setText('')
  }
  const pick = (i: number) => {
    const c = suggestions[i]
    if (!c) return commit()
    add([{ name: c.name, email: c.email }])
    setText('')
  }

  return (
    <div className="relative flex min-h-10 items-center gap-1 border-b border-divider px-4 py-1 focus-within:border-primary" onClick={() => inputRef.current?.focus()}>
      <span className="mr-1 text-sm text-fg-muted">{label}</span>
      <ul className="flex min-w-0 flex-1 flex-wrap items-center gap-1" aria-label={`${label} recipients`}>
        {value.map((a, i) => {
          const valid = isValidEmail(a.email)
          return (
            <li
              key={`${a.email}-${i}`}
              title={a.email}
              className={`flex h-6 max-w-full items-center gap-1 rounded-full border pl-0.5 pr-1 text-sm ${
                valid ? 'border-divider bg-surface-3 text-fg' : 'border-error bg-error/10 text-error'
              }`}
            >
              <Avatar name={a.name || a.email} className="size-5 text-2xs" />
              <span className="truncate">{a.name || a.email}</span>
              <button
                type="button"
                aria-label={`Remove ${a.email}`}
                className="relative inline-flex size-4 items-center justify-center rounded-full hover:bg-hover after:absolute after:-inset-2 pointer-coarse:after:-inset-3"
                onClick={(e) => {
                  e.stopPropagation()
                  onChange(value.filter((_, j) => j !== i))
                }}
              >
                <X className="size-3" />
              </button>
            </li>
          )
        })}
        <li className="min-w-[120px] flex-1">
          <input
            ref={inputRef}
            aria-label={label}
            role="combobox"
            aria-expanded={suggestions.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            autoFocus={autoFocus}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false)
              commit()
            }}
            onPaste={(e) => {
              const pasted = e.clipboardData.getData('text')
              if (/[,;\n]/.test(pasted)) {
                e.preventDefault()
                const { parsed, rest } = parseAddresses(text + pasted)
                add(parsed)
                setText(rest)
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' && suggestions.length) {
                e.preventDefault()
                setActive((a) => (a + 1) % suggestions.length)
              } else if (e.key === 'ArrowUp' && suggestions.length) {
                e.preventDefault()
                setActive((a) => (a - 1 + suggestions.length) % suggestions.length)
              } else if ((e.key === 'Enter' || e.key === 'Tab') && q) {
                if (e.key === 'Enter' || suggestions.length) e.preventDefault()
                pick(active)
              } else if (e.key === ',' || e.key === ';') {
                e.preventDefault()
                commit()
              } else if (e.key === 'Backspace' && !text && value.length) {
                onChange(value.slice(0, -1))
              }
            }}
            className="h-7 w-full bg-transparent text-sm text-fg outline-none"
          />
        </li>
      </ul>
      {trailing}
      {suggestions.length > 0 && (
        <ul id={listId} role="listbox" className="absolute left-12 right-4 top-full z-20 mt-0.5 max-h-64 overflow-y-auto rounded-lg bg-surface py-2 shadow-lg ring-1 ring-divider">
          {suggestions.map((c, i) => (
            <li
              key={c.id}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault() // keep focus in the input
                pick(i)
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 px-4 py-1.5 ${i === active ? 'bg-hover' : ''}`}
            >
              <Avatar name={c.name || c.email} className="size-8 text-sm" />
              <span className="min-w-0">
                {c.name && <span className="block truncate text-sm text-fg">{c.name}</span>}
                <span className="block truncate text-xs text-fg-muted">{c.email}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
