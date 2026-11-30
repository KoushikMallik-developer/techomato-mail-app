import { useEffect, useState } from 'react'
import { useAppDispatch } from '@/app/store'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useCreateFolderMutation, useRenameFolderMutation } from '@/features/mail/mailApi'
import { showToast } from '@/features/ui/toastSlice'

interface Props {
  open: boolean
  onClose: () => void
  /** Set to rename this label instead of creating one. */
  renaming?: string
}

/** Gmail's "New label" / "Edit label" dialog. Labels are IMAP folders on the server. */
export function LabelDialog({ open, onClose, renaming }: Props) {
  const dispatch = useAppDispatch()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [create, c] = useCreateFolderMutation()
  const [rename, r] = useRenameFolderMutation()
  useEffect(() => {
    if (open) {
      setName(renaming ?? '')
      setError('')
    }
  }, [open, renaming])

  const submit = async () => {
    const value = name.trim()
    if (!value) return setError('Please enter a label name.')
    if (value.length > 200) return setError('Label names can be up to 200 characters.')
    const result = renaming ? await rename({ name: renaming, new_name: value }) : await create(value)
    if ('error' in result && result.error) {
      setError((result.error as { message: string }).message)
      return
    }
    dispatch(showToast(renaming ? `Label renamed to “${value}”.` : `Label “${value}” created.`))
    onClose()
  }

  return (
    <Dialog
      open={open}
      title={renaming ? 'Edit label' : 'New label'}
      onClose={onClose}
      actions={
        <>
          <Button variant="text" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="text" onClick={submit} disabled={c.isLoading || r.isLoading || !name.trim()}>
            {renaming ? 'Save' : 'Create'}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <label htmlFor="label-name" className="mb-2 block text-fg">
          {renaming ? 'Label name' : 'Please enter a new label name:'}
        </label>
        <input
          id="label-name"
          autoFocus
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
          aria-invalid={!!error}
          aria-describedby={error ? 'label-error' : undefined}
          className="h-10 w-full rounded border border-outline bg-surface px-3 text-fg outline-none focus:border-primary focus:ring-1 focus:ring-primary"
        />
        {error && (
          <p id="label-error" role="alert" className="mt-2 text-error">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  )
}
