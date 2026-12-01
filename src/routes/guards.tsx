import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAppSelector } from '@/app/store'
import { LogoMark } from '@/components/ui/Logo'

function Splash() {
  return (
    <div className="flex h-full items-center justify-center bg-bg" role="status" aria-label="Loading TMail">
      <LogoMark className="size-16 animate-[tmail-pulse_1.5s_ease-in-out_infinite]" />
    </div>
  )
}

/** Signed-in only. UX guard — the API enforces auth on every request regardless. */
export function RequireAuth() {
  const status = useAppSelector((s) => s.auth.status)
  const location = useLocation()
  if (status === 'unknown') return <Splash />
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
