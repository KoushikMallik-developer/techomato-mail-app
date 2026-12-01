import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  actions: ReactNode
}

/** Basic dialog on the native <dialog> element (focus trap and Esc for free). */
export function Dialog({ open, title, onClose, children, actions }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal?.()
    if (!open && d.open) d.close?.()
  }, [open])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="dialog-title"
      className="m-auto w-[calc(100%-32px)] max-w-md rounded-xl border border-divider bg-surface p-6 text-fg shadow-[0_24px_64px_-16px_rgba(0,0,0,.45)] backdrop:bg-black/45"
    >
      {open && (
        <>
          <h2 id="dialog-title" className="mb-3 text-lg font-semibold">
            {title}
          </h2>
          <div className="text-sm text-fg-muted">{children}</div>
          <div className="mt-6 flex justify-end gap-2">{actions}</div>
        </>
      )}
    </dialog>
  )
}
