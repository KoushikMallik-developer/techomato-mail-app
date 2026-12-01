import { Settings, ShieldCheck } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { Avatar } from '@/components/ui/Avatar'
import { logout } from '@/features/auth/authSlice'
import { useDismiss } from '@/hooks/useDismiss'

export function AccountMenu() {
  const user = useAppSelector((s) => s.auth.user)!
  const dispatch = useAppDispatch()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)
  const name = user.profile.display_name || user.full_name

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`TMail Account: ${name} (${user.email})`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((o) => !o)}
        className="ml-1 inline-flex size-10 items-center justify-center rounded-full hover:ring-2 hover:ring-shell-field-hover"
      >
        <Avatar name={name} />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Account"
          className="absolute right-0 top-12 z-40 w-[min(340px,calc(100vw-16px))] overflow-hidden rounded-xl border border-divider bg-surface text-fg
            shadow-[0_12px_32px_-8px_rgba(0,0,0,.28)] animate-[tmail-pop_.16s_cubic-bezier(.2,.9,.3,1)]"
        >
          <div className="flex items-center justify-between border-b border-divider px-4 py-2.5 text-xs text-fg-muted">
            <span className="font-semibold text-fg">Techomato Mail</span>
            <button type="button" onClick={() => dispatch(logout())} className="rounded-md px-2 py-1 font-semibold text-primary hover:bg-hover">
              Sign out
            </button>
          </div>
          <div className="flex items-center gap-4 px-4 py-4">
            <Avatar name={name} className="size-14 text-2xl" />
            <div className="min-w-0">
              <p className="truncate text-base font-semibold">{name}</p>
              <p className="truncate text-sm text-fg-muted">{user.email}</p>
              <Link to="/settings/account" onClick={close} className="mt-1 inline-block text-sm font-semibold text-primary hover:underline">
                Manage your TMail Account
              </Link>
            </div>
          </div>
          <div className="flex flex-col border-t border-divider p-1.5">
            {(user.role === 'admin' || user.role === 'super_admin') && (
              <Link to="/admin/overview" onClick={close} className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm hover:bg-hover">
                <ShieldCheck className="size-[18px] text-fg-muted" aria-hidden /> Admin console
              </Link>
            )}
            <Link to="/settings/general" onClick={close} className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm hover:bg-hover">
              <Settings className="size-[18px] text-fg-muted" aria-hidden /> Settings
            </Link>
          </div>
          <p className="border-t border-divider px-4 py-2.5 text-xs text-fg-muted">
            <Link to="/privacy" className="hover:underline">Privacy Policy</Link> · <Link to="/terms" className="hover:underline">Terms of Service</Link>
          </p>
        </div>
      )}
    </div>
  )
}
