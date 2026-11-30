import { ChevronDown, ChevronUp, type LucideIcon, Pencil, Plus, Tag } from 'lucide-react'
import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAppSelector } from '@/app/store'
import { byRole, customFolders, FOLDERS, labelName, labelPath, MORE_FOLDERS, type FolderView } from '@/features/mail/folders'
import { fileSize } from '@/features/mail/format'
import { type Folder, useFoldersQuery } from '@/features/mail/mailApi'

interface Props {
  expanded: boolean
  onCompose: () => void
  onCreateLabel: () => void
  onNavigate?: () => void
}

interface LinkProps {
  to: string
  label: string
  icon: LucideIcon
  count?: number
  expanded: boolean
  onNavigate?: () => void
}

function FolderLink({ to, label, icon: Icon, count, expanded, onNavigate }: LinkProps) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      title={expanded ? undefined : label}
      className={({ isActive }) =>
        `flex h-8 items-center gap-4 text-sm transition-colors ${expanded ? 'mr-4 rounded-r-full pl-[26px] pr-3' : 'mx-auto w-14 justify-center rounded-full'}
        ${isActive ? 'bg-primary-container font-bold text-fg' : 'text-fg hover:bg-hover'}`
      }
    >
      {({ isActive }) => (
        <>
          <Icon className="size-5 shrink-0" strokeWidth={isActive ? 2.4 : 1.8} aria-hidden />
          {expanded && <span className={`flex-1 truncate ${count ? 'font-bold' : ''}`}>{label}</span>}
          {expanded && !!count && (
            <span className="text-xs font-bold tabular-nums">
              {count.toLocaleString()}
              <span className="sr-only"> unread</span>
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

const badge = (view: FolderView, folder: Folder | undefined) =>
  !folder || !view.badge ? undefined : view.badge === 'total' ? folder.total : folder.unread

export function Sidebar({ expanded, onCompose, onCreateLabel, onNavigate }: Props) {
  const [more, setMore] = useState(false)
  const ready = useAppSelector((s) => s.auth.user?.mailbox_status === 'ready')
  const quotaMb = useAppSelector((s) => s.auth.user?.mailbox_quota_mb)
  const { data: folders } = useFoldersQuery(undefined, { skip: !ready, pollingInterval: 60_000 })
  const link = (v: FolderView) => (
    <FolderLink key={v.key} to={`/mail/${v.key}`} label={v.label} icon={v.icon} count={v.flagged ? undefined : badge(v, byRole(folders, v.role))} expanded={expanded} onNavigate={onNavigate} />
  )
  return (
    <nav aria-label="Mailbox" className={`flex h-full shrink-0 flex-col overflow-y-auto pb-4 transition-[width] duration-200 ${expanded ? 'w-[256px]' : 'w-[72px]'}`}>
      <div className={`pb-4 pt-2 ${expanded ? 'pl-2' : 'flex justify-center'}`}>
        <button
          type="button"
          onClick={onCompose}
          aria-label="Compose"
          className={`flex h-14 items-center gap-3 rounded-2xl bg-compose text-sm font-medium text-fg transition-[box-shadow,background-color]
            hover:bg-compose-hover hover:shadow-md ${expanded ? 'min-w-[138px] pl-4 pr-6' : 'w-14 justify-center'}`}
        >
          <Pencil className="size-6" aria-hidden />
          {expanded && 'Compose'}
        </button>
      </div>

      {FOLDERS.map(link)}
      {more && MORE_FOLDERS.map(link)}
      <button
        type="button"
        onClick={() => setMore((m) => !m)}
        aria-expanded={more}
        className={`flex h-8 items-center gap-4 text-sm text-fg hover:bg-hover ${expanded ? 'mr-4 rounded-r-full pl-[26px]' : 'mx-auto w-14 justify-center rounded-full'}`}
      >
        {more ? <ChevronUp className="size-5" aria-hidden /> : <ChevronDown className="size-5" aria-hidden />}
        {expanded ? (more ? 'Less' : 'More') : <span className="sr-only">{more ? 'Less' : 'More'}</span>}
      </button>

      {expanded && (
        <div className="mr-4 mt-4 flex h-10 items-center justify-between pl-[26px] pr-1">
          <h2 className="text-base font-medium text-fg">Labels</h2>
          <button type="button" aria-label="Create new label" className="inline-flex size-8 items-center justify-center rounded-full text-fg-muted hover:bg-hover" onClick={onCreateLabel}>
            <Plus className="size-5" />
          </button>
        </div>
      )}
      {customFolders(folders).map((f) => (
        <FolderLink key={f.name} to={labelPath(f.name)} label={labelName(f)} icon={Tag} count={f.unread} expanded={expanded} onNavigate={onNavigate} />
      ))}
      {expanded && folders && <Storage folders={folders} quotaMb={quotaMb} />}
    </nav>
  )
}

/** Gmail's storage meter at the bottom of the rail. */
function Storage({ folders, quotaMb }: { folders: Folder[]; quotaMb?: number | null }) {
  const used = folders.reduce((n, f) => n + (f.size ?? 0), 0)
  if (!used && !quotaMb) return null // server doesn't report sizes
  const quota = quotaMb ? quotaMb * 1024 * 1024 : 0
  const pct = quota ? Math.min(100, Math.round((used / quota) * 100)) : 0
  return (
    <div className="mt-auto pl-[26px] pr-6 pt-6 text-xs text-fg-muted">
      {quota > 0 && (
        <div className="mb-1.5 h-1 overflow-hidden rounded-full bg-divider" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Storage used">
          <div className={`h-full rounded-full ${pct >= 90 ? 'bg-error' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
        </div>
      )}
      {quota ? `${fileSize(used)} of ${fileSize(quota)} used` : `${fileSize(used)} used`}
    </div>
  )
}
