import { useState } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { LabelDialog } from '@/components/mail/LabelDialog'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { customFolders, FOLDERS, MORE_FOLDERS, byRole, labelName } from '@/features/mail/folders'
import { useDeleteFolderMutation, useFoldersQuery } from '@/features/mail/mailApi'
import { showToast } from '@/features/ui/toastSlice'

const th = 'px-6 py-3 text-left text-xs font-medium uppercase tracking-wide text-fg-muted'
const td = 'px-6 py-3 text-sm text-fg'

export function LabelsTab() {
  const dispatch = useAppDispatch()
  const ready = useAppSelector((s) => s.auth.user?.mailbox_status === 'ready')
  const { data: folders, isLoading } = useFoldersQuery(undefined, { skip: !ready })
  const [dialog, setDialog] = useState<{ renaming?: string } | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [remove, { isLoading: deleting }] = useDeleteFolderMutation()

  if (!ready) return <p className="px-6 py-8 text-sm text-fg-muted">Labels are available once your mailbox is ready.</p>
  if (isLoading || !folders) return <p className="px-6 py-8 text-sm text-fg-muted">Loading…</p>

  const confirmRemove = async () => {
    if (!removing) return
    const r = await remove(removing)
    dispatch(showToast('error' in r ? (r.error as { message: string }).message : `Label “${removing}” removed. Its conversations were moved to Archive.`, 'error' in r ? 'error' : 'default'))
    setRemoving(null)
  }

  return (
    <div>
      <table className="w-full">
        <thead>
          <tr className="border-b border-divider">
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

      <div className="flex items-center justify-between border-b border-divider px-6 py-4">
        <h2 className="text-sm font-medium text-fg">Labels</h2>
        <Button variant="tonal" onClick={() => setDialog({})}>
          Create new label
        </Button>
      </div>
      {customFolders(folders).length === 0 ? (
        <p className="px-6 py-6 text-sm text-fg-muted">You haven't created any labels yet.</p>
      ) : (
        <table className="w-full">
          <tbody>
            {customFolders(folders).map((f) => (
              <tr key={f.name} className="border-b border-divider">
                <td className={td}>{labelName(f)}</td>
                <td className={`${td} tabular-nums text-fg-muted`}>
                  {f.total.toLocaleString()} {f.total === 1 ? 'conversation' : 'conversations'}
                </td>
                <td className={`${td} whitespace-nowrap text-right`}>
                  <button type="button" className="mr-4 font-medium text-primary hover:underline" onClick={() => setDialog({ renaming: f.name })}>
                    edit
                  </button>
                  <button type="button" className="font-medium text-primary hover:underline" onClick={() => setRemoving(f.name)}>
                    remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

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
    </div>
  )
}
