import { restoreSession } from '@/features/auth/authSlice'
import { Button } from '@/components/ui/Button'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { LogoMark } from '@/components/ui/Logo'

function Splash() {
  return (
    <div className="flex h-full items-center justify-center bg-bg" role="status" aria-label="Loading Techomato Email">
      <LogoMark className="size-16 animate-pulse" />
    </div>
  )
}

function Unreachable() {
  const dispatch = useAppDispatch()
  return (
    <div role="alert" className="flex h-full flex-col items-center justify-center gap-4 bg-bg px-6 text-center">
      <LogoMark className="size-16" />
      <h1 className="text-xl font-semibold text-fg">Can't reach Techomato Email</h1>
      <p className="text-fg-muted">Check your connection, then try again. You have not been signed out.</p>
      <Button onClick={() => void dispatch(restoreSession())}>Try again</Button>
    </div>
  )
}

/** Signed-in only. UX guard — the API enforces auth on every request regardless. */
export function RequireAuth() {
  const status = useAppSelector((s) => s.auth.status)
  const location = useLocation()
  if (status === 'unknown') return <Splash />
  if (status === 'unreachable') return <Unreachable />
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Signed-out only (login, password recovery): bounce signed-in users to their inbox. */
export function RedirectIfAuthed() {
  const status = useAppSelector((s) => s.auth.status)
  if (status === 'unknown') return <Splash />
  if (status === 'authenticated') return <Navigate to="/mail/inbox" replace />
  return <Outlet />
}

/** Admins only (inside RequireAuth). UX guard: every /admin API route checks the role itself. */
export function RequireAdmin() {
  const role = useAppSelector((s) => s.auth.user?.role)
  if (role !== 'admin' && role !== 'super_admin') return <Navigate to="/mail/inbox" replace />
  return <Outlet />
}
