import { Clock, Paperclip, Search, SlidersHorizontal, Star, MailOpen, X } from 'lucide-react'
import { useCallback, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { useDismiss } from '@/hooks/useDismiss'

export const RECENT_SEARCHES_KEY = 'tmail.recentSearches'
const QUICK = [
  { label: 'Unread', q: 'is:unread', icon: MailOpen },
  { label: 'Starred', q: 'is:starred', icon: Star },
  { label: 'Has attachment', q: 'has:attachment', icon: Paperclip },
]

const readRecent = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 5) : []
  } catch {
    return []
  }
}
const remember = (q: string) => {
  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify([q, ...readRecent().filter((x) => x !== q)].slice(0, 5)))
  } catch {
    // private window or blocked storage: recent searches are a convenience
  }
}

const quote = (v: string) => (/\s/.test(v) ? `"${v.replace(/"/g, '')}"` : v)

/** Builds a search query from the advanced-search fields, using the API's Gmail-style operators. */
export function buildQuery(f: { from: string; to: string; subject: string; words: string; after: string; before: string; attachment: boolean; unread: boolean }) {
  return [
    f.from.trim() && `from:${quote(f.from.trim())}`,
    f.to.trim() && `to:${quote(f.to.trim())}`,
    f.subject.trim() && `subject:${quote(f.subject.trim())}`,
    f.after && `after:${f.after.replace(/-/g, '/')}`,
    f.before && `before:${f.before.replace(/-/g, '/')}`,
    f.attachment && 'has:attachment',
    f.unread && 'is:unread',
    f.words.trim(),
  ]
    .filter(Boolean)
    .join(' ')
}

const EMPTY = { from: '', to: '', subject: '', words: '', after: '', before: '', attachment: false, unread: false }

/** Search field on the app bar: suggestions on focus and an advanced-search panel, like Gmail. */
export function SearchBox({ onSearch }: { onSearch: (q: string) => void }) {
  const [panel, setPanel] = useState<'none' | 'suggest' | 'advanced'>('none')
  const [value, setValue] = useState('')
  const [adv, setAdv] = useState(EMPTY)
  const ref = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const close = useCallback(() => setPanel('none'), [])
  useDismiss(ref, panel !== 'none', close)

  const run = (q: string) => {
    const query = q.trim()
    if (!query) return
    remember(query)
    setValue(query)
    setPanel('none')
    input.current?.blur()
    onSearch(query)
  }
  const recent = panel === 'suggest' ? readRecent() : []
  const field = (key: 'from' | 'to' | 'subject' | 'words', label: string) => (
    <label className="grid grid-cols-[110px_1fr] items-center gap-3 text-sm text-fg-muted">
      {label}
      <input value={adv[key]} onChange={(e) => setAdv((a) => ({ ...a, [key]: e.target.value }))} className="h-9 border-b border-divider bg-transparent text-fg outline-none focus:border-primary" />
    </label>
  )

  return (
    <div ref={ref} className="relative min-w-0 max-w-[680px] flex-1">
      <form
        role="search"
        className={`group flex h-10 items-center rounded-lg transition-colors ${
          panel === 'none' ? 'bg-shell-field text-on-shell hover:bg-shell-field-hover' : 'bg-surface text-fg shadow-[0_2px_8px_rgba(0,0,0,.25)]'
        } ${panel !== 'none' ? 'rounded-b-none' : ''}`}
        onSubmit={(e: FormEvent) => {
          e.preventDefault()
          run(value)
        }}
      >
        <button type="submit" aria-label="Search" title="Search" className={`inline-flex size-10 shrink-0 items-center justify-center rounded-lg ${panel === 'none' ? 'text-on-shell-muted' : 'text-fg-muted'}`}>
          <Search className="size-[18px]" />
        </button>
        <input
          ref={input}
          type="search"
          name="q"
          aria-label="Search mail"
          placeholder="Search mail"
          autoComplete="off"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => panel === 'none' && setPanel('suggest')}
          className={`h-full min-w-0 flex-1 bg-transparent pr-2 text-[15px] outline-none [&::-webkit-search-cancel-button]:hidden ${
            panel === 'none' ? 'placeholder:text-on-shell-muted' : 'placeholder:text-fg-subtle'
          }`}
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            title="Clear search"
            onClick={() => {
              setValue('')
              input.current?.focus()
            }}
            className={`inline-flex size-8 items-center justify-center rounded-md ${panel === 'none' ? 'text-on-shell-muted hover:bg-shell-field-hover' : 'text-fg-muted hover:bg-hover'}`}
          >
            <X className="size-4" />
          </button>
        )}
        <button
          type="button"
          aria-label="Advanced search"
          title="Advanced search"
          aria-expanded={panel === 'advanced'}
          onClick={() => setPanel((p) => (p === 'advanced' ? 'none' : 'advanced'))}
          className={`mr-1 inline-flex size-8 items-center justify-center rounded-md ${panel === 'none' ? 'text-on-shell-muted hover:bg-shell-field-hover' : 'text-fg-muted hover:bg-hover'}`}
        >
          <SlidersHorizontal className="size-4" />
        </button>
      </form>

      {panel === 'suggest' && (
        <div className="absolute inset-x-0 top-10 z-40 rounded-b-lg border-t border-divider bg-surface p-2 text-fg shadow-[0_12px_24px_-6px_rgba(0,0,0,.3)]">
          <p className="px-2 pb-1.5 pt-1 text-xs font-semibold text-fg-muted">Quick filters</p>
          <div className="flex flex-wrap gap-1.5 px-2 pb-2">
            {QUICK.map(({ label, q, icon: Icon }) => (
              <button key={q} type="button" onClick={() => run(q)} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-divider px-3 text-sm hover:border-outline hover:bg-hover">
                <Icon className="size-4 text-fg-muted" aria-hidden /> {label}
              </button>
            ))}
          </div>
          {recent.length > 0 && (
            <>
              <p className="border-t border-divider px-2 pb-1 pt-2.5 text-xs font-semibold text-fg-muted">Recent searches</p>
              {recent.map((q) => (
                <button key={q} type="button" onClick={() => run(q)} className="flex h-9 w-full items-center gap-3 rounded-md px-2 text-left text-sm hover:bg-hover">
                  <Clock className="size-4 shrink-0 text-fg-subtle" aria-hidden />
                  <span className="truncate">{q}</span>
                </button>
              ))}
            </>
          )}
          <p className="mt-1 border-t border-divider px-2 pt-2 text-xs text-fg-subtle">
            Tip: combine <code className="rounded bg-surface-2 px-1">from:</code> <code className="rounded bg-surface-2 px-1">subject:</code>{' '}
            <code className="rounded bg-surface-2 px-1">in:sent</code> <code className="rounded bg-surface-2 px-1">after:2026/01/31</code>
          </p>
        </div>
      )}

      {panel === 'advanced' && (
        <form
          aria-label="Advanced search"
          className="absolute inset-x-0 top-10 z-40 space-y-2 rounded-b-lg border-t border-divider bg-surface p-5 text-fg shadow-[0_12px_24px_-6px_rgba(0,0,0,.3)]"
          onSubmit={(e) => {
            e.preventDefault()
            run(buildQuery(adv))
          }}
        >
          {field('from', 'From')}
          {field('to', 'To')}
          {field('subject', 'Subject')}
          {field('words', 'Has the words')}
          <div className="grid grid-cols-[110px_1fr] items-center gap-3 text-sm text-fg-muted">
            Date
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" aria-label="After" value={adv.after} onChange={(e) => setAdv((a) => ({ ...a, after: e.target.value }))} className="h-9 rounded-lg border border-divider bg-surface px-2 text-fg" />
              <span>to</span>
              <input type="date" aria-label="Before" value={adv.before} onChange={(e) => setAdv((a) => ({ ...a, before: e.target.value }))} className="h-9 rounded-lg border border-divider bg-surface px-2 text-fg" />
            </div>
          </div>
          <div className="flex flex-wrap gap-5 pt-2 text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" className="size-4 accent-primary" checked={adv.attachment} onChange={(e) => setAdv((a) => ({ ...a, attachment: e.target.checked }))} />
              Has attachment
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" className="size-4 accent-primary" checked={adv.unread} onChange={(e) => setAdv((a) => ({ ...a, unread: e.target.checked }))} />
              Unread only
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="text" onClick={() => setAdv(EMPTY)}>
              Clear filter
            </Button>
            <Button type="submit" disabled={!buildQuery(adv)}>
              Search
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
