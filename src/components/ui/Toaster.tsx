import { X } from 'lucide-react'
import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { dismissToast, type Toast, toastActions } from '@/features/ui/toastSlice'

function Snackbar({ toast }: { toast: Toast }) {
  const dispatch = useAppDispatch()
  const duration = toast.duration ?? 6000
  useEffect(() => {
    if (!duration) return
    const t = setTimeout(() => dispatch(dismissToast(toast.id)), duration)
    return () => clearTimeout(t)
  }, [dispatch, toast.id, duration])
  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      className="flex min-h-12 w-full items-center gap-2 rounded-lg bg-snackbar py-1.5 pl-4 pr-1 text-sm text-surface shadow-[0_8px_24px_-6px_rgba(0,0,0,.4)]
        animate-[tmail-slide-up_.2s_ease-out] sm:w-auto sm:min-w-80 sm:max-w-xl"
    >
      <span className="flex-1">{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toastActions.get(toast.id)?.()
            dispatch(dismissToast(toast.id))
          }}
          className="h-9 rounded-md px-3 font-semibold text-primary-inverse hover:bg-surface/10"
        >
          {toast.action}
        </button>
      )}
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => dispatch(dismissToast(toast.id))}
        className="inline-flex size-9 items-center justify-center rounded-md hover:bg-surface/10"
      >
        <X className="size-5" />
      </button>
    </div>
  )
}

/** Snackbars, bottom-left. */
export function Toaster() {
  const toasts = useAppSelector((s) => s.toasts)
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-start gap-2 sm:left-6 sm:right-auto">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto w-full sm:w-auto">
          <Snackbar toast={t} />
        </div>
      ))}
    </div>
  )
}
