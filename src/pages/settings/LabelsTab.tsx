import { LoadError } from '@/components/ui/LoadError'
import { useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { LabelDialog } from '@/components/mail/LabelDialog'
import { Pencil, Tag, Trash2 } from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { customFolders, FOLDERS, MORE_FOLDERS, byRole, labelName } from '@/features/mail/folders'
import { useDeleteFolderMutation, useFoldersQuery } from '@/features/mail/mailApi'
import { showToast } from '@/features/ui/toastSlice'

const th = 'px-5 py-2.5 text-left text-xs font-semibold text-fg-muted'
const td = 'px-5 py-2.5 text-sm text-fg'
const card = 'rounded-xl border border-divider bg-surface overflow-hidden'

export function LabelsTab() {
  const dispatch = useAppDispatch()
  const ready = useAppSelector((s) => s.auth.user?.mailbox_status === 'ready')
  const { data: folders, isLoading, error, refetch } = useFoldersQuery(undefined, { skip: !ready })
  const [dialog, setDialog] = useState<{ renaming?: string } | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [remove, { isLoading: deleting }] = useDeleteFolderMutation()

  if (!ready) return <p className="text-sm text-fg-muted">Labels are available once your mailbox is ready.</p>
  if (error && !folders) return <LoadError what="your labels" onRetry={refetch} />
  if (isLoading || !folders) return <p className="text-sm text-fg-muted">Loading…</p>

  const confirmRemove = async () => {
    if (!removing) return
    const r = await remove(removing)
    dispatch(showToast('error' in r ? (r.error as { message: string }).message : `Label “${removing}” removed. Its conversations were moved to Archive.`, 'error' in r ? 'error' : 'default'))
    setRemoving(null)
  }

  return (
    <>
      <section className={card}>
      <div className="flex items-center justify-between gap-3 border-b border-divider px-5 py-3">
        <h3 className="text-sm font-semibold text-fg">Your labels</h3>
        <Button variant="tonal" onClick={() => setDialog({})}>
          Create new label
        </Button>
      </div>
      {customFolders(folders).length === 0 ? (
        <p className="px-5 py-6 text-sm text-fg-muted">You haven't created any labels yet. Labels group mail by project, client or person; move mail into one from the "Move to" menu.</p>
      ) : (
        <ul className="divide-y divide-divider">
          {customFolders(folders).map((f) => (
            <li key={f.name} className="flex items-center gap-3 px-5 py-2.5 text-sm">
              <Tag className="size-4 shrink-0 text-fg-muted" aria-hidden />
              <span className="min-w-0 flex-1 truncate font-medium text-fg">{labelName(f)}</span>
              <span className="tabular-nums text-fg-muted">
                {f.total.toLocaleString()} {f.total === 1 ? 'conversation' : 'conversations'}
              </span>
              <IconButton label={`Rename ${labelName(f)}`} onClick={() => setDialog({ renaming: f.name })}>
                <Pencil className="size-4" />
              </IconButton>
              <IconButton label={`Remove ${labelName(f)}`} onClick={() => setRemoving(f.name)}>
                <Trash2 className="size-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      </section>
      <section className={card}>
      <table className="w-full">
        <thead>
          <tr className="border-b border-divider bg-surface-3">
            <th className={th}>System labels</th>
            <th className={`${th} text-right`}>Messages</th>
          </tr>
        </thead>
        <tbody>
          {[...FOLDERS, ...MORE_FOLDERS].filter((v) => !v.flagged).map((v) => {
            const f = byRole(folders, v.role)
            return (
              <tr key={v.key} className="border-b border-divider">
                <td className={td}>{v.label}</td>
                <td className={`${td} text-right tabular-nums text-fg-muted`}>{f ? f.total.toLocaleString() : '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      </section>

      <LabelDialog open={!!dialog} renaming={dialog?.renaming} onClose={() => setDialog(null)} />
      <Dialog
        open={!!removing}
        title="Remove label"
        onClose={() => setRemoving(null)}
        actions={
          <>
            <Button variant="text" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button variant="text" onClick={confirmRemove} disabled={deleting}>
              Delete
            </Button>
          </>
        }
      >
        Remove the label “{removing}”? Its conversations are kept: they move to Archive.
      </Dialog>
    </>
  )
}
