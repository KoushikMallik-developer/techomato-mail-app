import { Archive, File, Inbox, type LucideIcon, Send, ShieldAlert, Star, Trash2 } from 'lucide-react'
import type { Folder, FolderRole } from './mailApi'

export interface FolderView {
  key: string
  label: string
  icon: LucideIcon
  /** IMAP special-use role this view shows; Starred is Inbox filtered to flagged messages. */
  role: FolderRole
  flagged?: boolean
  empty: string
  /** Sidebar badge: unread count (Gmail) or total for Drafts. */
  badge?: 'unread' | 'total'
}

export const FOLDERS: FolderView[] = [
  { key: 'inbox', label: 'Inbox', icon: Inbox, role: 'inbox', badge: 'unread', empty: 'Your inbox is empty.' },
  // Starred is a search (is:starred) across every folder except Trash and Spam, like Gmail.
  { key: 'starred', label: 'Starred', icon: Star, role: 'inbox', flagged: true, empty: 'No starred messages. Stars let you give messages a special status to make them easier to find.' },
  { key: 'sent', label: 'Sent', icon: Send, role: 'sent', empty: 'No sent messages! Send one now!' },
  { key: 'drafts', label: 'Drafts', icon: File, role: 'drafts', badge: 'total', empty: "You don't have any saved drafts." },
]

export const MORE_FOLDERS: FolderView[] = [
  { key: 'archive', label: 'Archive', icon: Archive, role: 'archive', empty: 'No conversations in Archive.' },
  { key: 'spam', label: 'Spam', icon: ShieldAlert, role: 'junk', badge: 'unread', empty: 'Hooray, no spam here!' },
  { key: 'trash', label: 'Trash', icon: Trash2, role: 'trash', empty: 'No conversations in Trash.' },
]

export interface CurrentFolder {
  /** Route of the list, e.g. /mail/inbox or /mail/label/Projects */
  path: string
  label: string
  /** IMAP mailbox the API is asked about */
  name: string
  role: FolderRole | null
  flagged: boolean
  empty: string
}

export const labelPath = (name: string) => `/mail/label/${encodeURIComponent(name)}`
export const labelName = (f: Folder) => (f.delimiter ? f.name.split(f.delimiter).join(' / ') : f.name)
export const byRole = (folders: Folder[] | undefined, role: FolderRole) => folders?.find((f) => f.role === role)
export const customFolders = (folders: Folder[] | undefined) =>
  (folders ?? []).filter((f) => !f.role).sort((a, b) => a.name.localeCompare(b.name))

/** Resolves the route params against the server's folder list; null = unknown folder. */
export function resolveFolder(key: string | undefined, label: string | undefined, folders: Folder[] | undefined): CurrentFolder | null {
  if (!folders) return null
  if (label !== undefined) {
    const f = folders.find((x) => x.name === label && !x.role)
    return f ? { path: labelPath(f.name), label: labelName(f), name: f.name, role: null, flagged: false, empty: 'No conversations with this label.' } : null
  }
  const view = [...FOLDERS, ...MORE_FOLDERS].find((v) => v.key === key)
  const f = view && byRole(folders, view.role)
  return view && f ? { path: `/mail/${view.key}`, label: view.label, name: f.name, role: view.role, flagged: !!view.flagged, empty: view.empty } : null
}
