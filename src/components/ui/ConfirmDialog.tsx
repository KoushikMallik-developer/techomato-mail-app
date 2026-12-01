import { useRef, useState, type ReactNode } from 'react'
import { Button } from './Button'
import { Dialog } from './Dialog'

interface Ask {
  title: string
  body: ReactNode
  confirm: string
  /** Red confirm button, for actions that destroy data */
  danger?: boolean
}

/**
 * The app's own confirm(): `await ask({...})` resolves true on confirm, false on Cancel or Esc.
 * Render `dialog` once in the component that calls the hook.
 */
export function useConfirm() {
  const [open, setOpen] = useState<Ask | null>(null)
  const resolve = useRef<(ok: boolean) => void>(() => {})
  const close = (ok: boolean) => {
    resolve.current(ok)
    resolve.current = () => {}
    setOpen(null)
  }
  const ask = (a: Ask) =>
    new Promise<boolean>((r) => {
      resolve.current(false) // a second ask cancels the first
      resolve.current = r
      setOpen(a)
    })
  const dialog = (
    <Dialog
      open={!!open}
      title={open?.title ?? ''}
      onClose={() => close(false)}
      actions={
        <>
          <Button variant="text" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button variant={open?.danger ? 'danger' : 'filled'} onClick={() => close(true)}>
            {open?.confirm}
          </Button>
        </>
      }
    >
      {open?.body}
    </Dialog>
  )
  return { ask, dialog }
}
