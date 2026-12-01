import { useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { actionToast, showToast } from '@/features/ui/toastSlice'
import { byRole, type CurrentFolder, resolveFolder } from './folders'
import { type Folder, type FolderRole, useDeleteMessagesMutation, useFoldersQuery, useMoveMutation, useSetFlagsMutation } from './mailApi'

export function useCurrentFolder() {
  const { folder: key, label } = useParams()
  const ready = useAppSelector((s) => s.auth.user?.mailbox_status === 'ready')
  const q = useFoldersQuery(undefined, { skip: !ready, pollingInterval: 60_000 })
  return { ready, folders: q.data, folder: resolveFolder(key, label, q.data), loading: q.isLoading, error: q.error, refetch: q.refetch }
}

const done = (n: number, what: string) => (n === 1 ? `Conversation ${what}.` : `${n} conversations ${what}.`)

/**
 * Gmail's message actions for the list toolbar and the reader. Each resolves true on success.
 * Render `dialog` once: it asks before anything is deleted forever.
 */
export function useMessageActions(folder: CurrentFolder, folders: Folder[]) {
  const dispatch = useAppDispatch()
  const [move] = useMoveMutation()
  const [del] = useDeleteMessagesMutation()
  const [flags] = useSetFlagsMutation()
  const { ask, dialog } = useConfirm()
  const target = (role: FolderRole) => byRole(folders, role)?.name

  /** "N conversations archived." with Undo, which moves them back from where they went. */
  const doneWithUndo = (n: number, what: string, from: string | null, newUids: number[]) => {
    if (!from || !newUids.length) return dispatch(showToast(done(n, what))) // server gave no new UIDs: nothing to undo with
    const undo = async () => {
      const r = await move({ folder: from, uids: newUids, to: folder.name })
      dispatch(showToast('error' in r ? "Couldn't undo that." : 'Action undone.', 'error' in r ? 'error' : 'default'))
    }
    dispatch(actionToast(done(n, what), 'Undo', undo))
  }

  const moveToFolder = async (uids: number[], to: string, what: string) => {
    if (!uids.length || to === folder.name) return false
    const r = await move({ folder: folder.name, uids, to })
    if ('error' in r) return false
    doneWithUndo(uids.length, what, to, r.data?.uids ?? [])
    return true
  }
  const moveTo = (uids: number[], role: FolderRole, what: string) => {
    const to = target(role)
    return to ? moveToFolder(uids, to, what) : Promise.resolve(false)
  }

  return {
    canArchive: folder.role !== 'archive' && !!target('archive'),
    canSpam: folder.role !== 'junk' && !!target('junk'),
    canMoveToInbox: folder.role !== 'inbox' && folder.role !== 'sent' && folder.role !== 'drafts',
    deleteForever: folder.role === 'trash',
    archive: (uids: number[]) => moveTo(uids, 'archive', 'archived'),
    spam: (uids: number[]) => moveTo(uids, 'junk', 'marked as spam'),
    moveToInbox: (uids: number[]) => moveTo(uids, 'inbox', 'moved to Inbox'),
    /** Any folder or label, for the "Move to" menu. */
    moveToFolder: (uids: number[], to: string, label: string) => moveToFolder(uids, to, `moved to ${label}`),
    remove: async (uids: number[]) => {
      if (!uids.length) return false
      if (
        folder.role === 'trash' &&
        !(await ask({
          title: uids.length === 1 ? 'Delete this conversation forever?' : `Delete ${uids.length} conversations forever?`,
          body: "They're removed from the server and can't be recovered.",
          confirm: 'Delete forever',
          danger: true,
        }))
      )
        return false
      const r = await del({ folder: folder.name, uids })
      if ('error' in r || !r.data) return false
      if (r.data.result === 'deleted') dispatch(showToast(done(uids.length, 'deleted forever')))
      else doneWithUndo(uids.length, 'moved to Trash', r.data.folder, r.data.uids)
      return true
    },
    setSeen: (uids: number[], seen: boolean) => flags({ folder: folder.name, uids, seen }),
    setFlagged: (uids: number[], flagged: boolean) => flags({ folder: folder.name, uids, flagged }),
    dialog,
  }
}
