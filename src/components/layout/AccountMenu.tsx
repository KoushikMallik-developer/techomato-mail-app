import { LogOut, Settings, ShieldCheck } from 'lucide-react'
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
        className="ml-1 inline-flex size-12 items-center justify-center rounded-full hover:bg-hover"
      >
        <Avatar name={name} />
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Account"
          className="absolute right-0 top-14 z-40 w-[min(410px,calc(100vw-16px))] rounded-[28px] bg-surface-2 p-2 text-center shadow-xl"
        >
          <p className="px-10 pt-3 text-sm font-medium text-fg">{user.email}</p>
          <div className="mx-auto mt-5 w-fit">
            <Avatar name={name} className="size-20 text-4xl" />
          </div>
          <p className="mt-3 text-[22px] text-fg">Hi, {name.split(' ')[0]}!</p>
          <Link
            to="/settings/account"
            onClick={close}
            className="mt-4 inline-flex h-10 items-center rounded-full border border-outline px-6 text-sm font-medium text-primary hover:bg-primary/10"
          >
            Manage your TMail Account
          </Link>
          {(user.role === 'admin' || user.role === 'super_admin') && (
            <Link to="/admin/overview" onClick={close} className="ml-2 mt-4 inline-flex h-10 items-center gap-2 rounded-full border border-outline px-4 text-sm font-medium text-primary hover:bg-primary/10">
              <ShieldCheck className="size-4" aria-hidden /> Admin console
            </Link>
          )}
          <div className="mt-4 flex gap-1 overflow-hidden rounded-3xl">
            <Link to="/settings/general" onClick={close} className="flex flex-1 items-center justify-center gap-3 bg-surface py-4 text-sm font-medium hover:bg-hover">
              <Settings className="size-5" aria-hidden /> Settings
            </Link>
            <button
              type="button"
              onClick={() => dispatch(logout())}
              className="flex flex-1 items-center justify-center gap-3 bg-surface py-4 text-sm font-medium hover:bg-hover"
            >
              <LogOut className="size-5" aria-hidden /> Sign out
            </button>
          </div>
          <p className="py-3 text-xs text-fg-muted">
            <Link to="/privacy" className="hover:underline">Privacy Policy</Link> • <Link to="/terms" className="hover:underline">Terms of Service</Link>
          </p>
        </div>
      )}
    </div>
  )
}
