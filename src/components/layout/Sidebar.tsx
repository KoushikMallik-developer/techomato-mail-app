import { type LucideIcon, Pencil, Plus, Tag } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useAppSelector } from '@/app/store'
import { colorFor } from '@/components/ui/Avatar'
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
  /** Unread counts are the call to action (tomato); totals such as Drafts are quiet. */
  quiet?: boolean
  dot?: string
  expanded: boolean
  onNavigate?: () => void
}

function FolderLink({ to, label, icon: Icon, count, quiet, dot, expanded, onNavigate }: LinkProps) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      title={expanded ? undefined : label}
      className={({ isActive }) =>
        `relative flex h-9 items-center gap-3 rounded-lg text-sm transition-colors ${expanded ? 'mx-2 pl-3 pr-2.5' : 'mx-auto w-12 justify-center'}
        ${isActive ? 'bg-primary-container font-semibold text-fg' : 'text-fg hover:bg-hover'}`
      }
    >
      {({ isActive }) => (
        <>
          {dot ? (
            <span className="flex size-[18px] shrink-0 items-center justify-center" aria-hidden>
              <span className="size-2.5 rounded-full dark:brightness-150" style={{ backgroundColor: dot }} />
            </span>
          ) : (
            <Icon className={`size-[18px] shrink-0 ${isActive ? 'text-primary' : 'text-fg-muted'}`} strokeWidth={isActive ? 2.3 : 1.9} aria-hidden />
          )}
          {expanded && <span className={`flex-1 truncate ${count && !quiet ? 'font-semibold' : ''}`}>{label}</span>}
          {expanded && !!count && (
            <span className={`text-xs tabular-nums ${quiet ? 'text-fg-muted' : 'font-bold text-primary'}`}>
              {count.toLocaleString()}
              <span className="sr-only"> {quiet ? 'total' : 'unread'}</span>
            </span>
          )}
          {!expanded && !!count && !quiet && <span className="absolute right-2.5 top-1.5 size-2 rounded-full bg-primary ring-2 ring-bg" aria-hidden />}
        </>
      )}
    </NavLink>
  )
}


const badge = (view: FolderView, folder: Folder | undefined) =>
  !folder || !view.badge ? undefined : view.badge === 'total' ? folder.total : folder.unread

function GroupHeading({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <div className="mx-2 mb-1 mt-5 flex h-8 items-center justify-between pl-3 pr-1">
      <h2 className="text-xs font-semibold text-fg-muted">{children}</h2>
      {action}
    </div>
  )
}

export function Sidebar({ expanded, onCompose, onCreateLabel, onNavigate }: Props) {
  const ready = useAppSelector((s) => s.auth.user?.mailbox_status === 'ready')
  const quotaMb = useAppSelector((s) => s.auth.user?.mailbox_quota_mb)
  const { data: folders } = useFoldersQuery(undefined, { skip: !ready, pollingInterval: 60_000 })
  const link = (v: FolderView) => (
    <FolderLink
      key={v.key}
      to={`/mail/${v.key}`}
      label={v.label}
      icon={v.icon}
      count={v.flagged ? undefined : badge(v, byRole(folders, v.role))}
      quiet={v.badge === 'total'}
      expanded={expanded}
      onNavigate={onNavigate}
    />
  )
  const labels = customFolders(folders)
  return (
    <nav aria-label="Mailbox" className={`flex h-full shrink-0 flex-col gap-0.5 overflow-y-auto pb-4 transition-[width] duration-200 ${expanded ? 'w-[256px]' : 'w-[68px]'}`}>
      <div className={`pb-3 pt-3 ${expanded ? 'px-2' : 'flex justify-center'}`}>
        <button
          type="button"
          onClick={onCompose}
          aria-label="Compose"
          title={expanded ? undefined : 'Compose'}
          className={`flex h-11 items-center gap-2.5 rounded-lg bg-compose text-sm font-semibold text-on-primary shadow-[0_1px_2px_rgba(0,0,0,.2),0_4px_12px_-4px_rgba(201,61,36,.5)]
            transition-[background-color,box-shadow] hover:bg-compose-hover active:shadow-none ${expanded ? 'w-full justify-center' : 'w-11 justify-center'}`}
        >
          <Pencil className="size-[18px]" aria-hidden />
          {expanded && 'Compose'}
        </button>
      </div>

      {expanded && <GroupHeading>Folders</GroupHeading>}
      {FOLDERS.map(link)}
      {MORE_FOLDERS.map(link)}

      {expanded ? (
        <GroupHeading
          action={
            <button type="button" aria-label="Create new label" title="Create new label" className="inline-flex size-7 items-center justify-center rounded-md text-fg-muted hover:bg-hover hover:text-fg pointer-coarse:size-10" onClick={onCreateLabel}>
              <Plus className="size-4" />
            </button>
          }
        >
          Labels
        </GroupHeading>
      ) : (
        labels.length > 0 && <hr className="mx-4 my-2 border-divider" />
      )}
      {labels.map((f) => (
        <FolderLink key={f.name} to={labelPath(f.name)} label={labelName(f)} icon={Tag} dot={colorFor(f.name)} count={f.unread} expanded={expanded} onNavigate={onNavigate} />
      ))}
      {expanded && folders && labels.length === 0 && (
        <button type="button" onClick={onCreateLabel} className="mx-2 rounded-lg px-3 py-1.5 text-left text-xs text-fg-subtle hover:bg-hover hover:text-fg">
          Group mail by project or person. Create a label
        </button>
      )}
      {expanded && folders && <Storage folders={folders} quotaMb={quotaMb} />}
    </nav>
  )
}

/** Storage meter at the bottom of the rail. */
function Storage({ folders, quotaMb }: { folders: Folder[]; quotaMb?: number | null }) {
  const used = folders.reduce((n, f) => n + (f.size ?? 0), 0)
  if (!used && !quotaMb) return null // server doesn't report sizes
  const quota = quotaMb ? quotaMb * 1024 * 1024 : 0
  const pct = quota ? Math.min(100, Math.round((used / quota) * 100)) : 0
  return (
    <div className="mx-2 mt-auto px-3 pt-6 text-xs text-fg-muted">
      {quota > 0 && (
        <div className="mb-1.5 h-1 overflow-hidden rounded-full bg-divider" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Storage used">
          <div className={`h-full rounded-full ${pct >= 90 ? 'bg-error' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
        </div>
      )}
      {quota ? `${fileSize(used)} of ${fileSize(quota)} used` : `${fileSize(used)} used`}
    </div>
  )
}
