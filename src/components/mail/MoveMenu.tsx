import { Archive, FolderInput, Inbox, Tag } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { ToolButton } from '@/components/ui/Button'
import { byRole, customFolders, labelName } from '@/features/mail/folders'
import type { Folder } from '@/features/mail/mailApi'
import { useDismiss } from '@/hooks/useDismiss'

/** "Move to" menu: Inbox, Archive and every label except the folder the mail is in. */
export function MoveMenu({ folders, current, onMove }: { folders: Folder[]; current: string; onMove: (to: string, label: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)
  const inbox = byRole(folders, 'inbox')
  const archive = byRole(folders, 'archive')
  const targets = [
    ...(inbox ? [{ name: inbox.name, label: 'Inbox', icon: Inbox }] : []),
    ...(archive ? [{ name: archive.name, label: 'Archive', icon: Archive }] : []),
    ...customFolders(folders).map((f) => ({ name: f.name, label: labelName(f), icon: Tag })),
  ].filter((t) => t.name !== current)
  if (!targets.length) return null
  return (
    <div ref={ref} className="relative">
      <ToolButton label="Move to" icon={FolderInput} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} />
      {open && (
        <div
          role="menu"
          aria-label="Move to"
          className="absolute left-0 top-10 z-30 max-h-80 min-w-52 overflow-y-auto rounded-xl border border-divider bg-surface p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,.28)] animate-[tmail-pop_.14s_ease-out]"
        >
          <p className="px-3 pb-1 pt-2 text-xs font-semibold text-fg-muted">Move to</p>
          {targets.map(({ name, label, icon: Icon }) => (
            <button
              key={name}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onMove(name, label)
              }}
              className="flex h-9 w-full items-center gap-3 rounded-lg px-3 text-left text-sm text-fg hover:bg-hover"
            >
              <Icon className="size-4 shrink-0 text-fg-muted" aria-hidden />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
