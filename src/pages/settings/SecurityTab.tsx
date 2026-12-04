import { LoadError } from '@/components/ui/LoadError'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Laptop, Smartphone, XCircle } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAppDispatch } from '@/app/store'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { authApi } from '@/features/auth/authApi'
import { passwordSchema } from '@/features/auth/schemas'
import type { DeviceSession, LoginEvent } from '@/features/auth/types'
import { showToast } from '@/features/ui/toastSlice'
import { errorCode, errorMessage } from '@/lib/api'
import { SettingRow } from './SettingsPage'

const changeSchema = z
  .object({ current_password: z.string().min(1, 'Enter your current password'), new_password: passwordSchema, confirm: z.string() })
  .refine((d) => d.new_password === d.confirm, { path: ['confirm'], message: "Those passwords didn't match." })

/** Short device label from a user-agent string. */
export function describeAgent(ua: string | null): { label: string; mobile: boolean } {
  if (!ua) return { label: 'Unknown device', mobile: false }
  const mobile = /Mobile|Android|iPhone|iPad/i.test(ua)
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser'
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : ''
  return { label: os ? `${browser} on ${os}` : browser, mobile }
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function ChangePassword() {
  const dispatch = useAppDispatch()
  const { register, handleSubmit, formState, reset, setError } = useForm<z.infer<typeof changeSchema>>({ resolver: zodResolver(changeSchema) })
  const submit = handleSubmit(async (v) => {
    try {
      await authApi.changePassword(v.current_password, v.new_password)
      reset()
      dispatch(showToast('Password changed. Other devices were signed out.'))
    } catch (e) {
      setError(errorCode(e) === 'invalid_credentials' ? 'current_password' : 'new_password', { message: errorMessage(e) })
    }
  })
  return (
    <form noValidate onSubmit={submit} className="flex max-w-md flex-col gap-4">
      <TextField label="Current password" type="password" autoComplete="current-password" error={formState.errors.current_password?.message} {...register('current_password')} />
      <TextField label="New password" type="password" autoComplete="new-password" error={formState.errors.new_password?.message} {...register('new_password')} />
      <TextField label="Confirm new password" type="password" autoComplete="new-password" error={formState.errors.confirm?.message} {...register('confirm')} />
      <div>
        <Button type="submit" disabled={formState.isSubmitting}>
          Change password
        </Button>
      </div>
    </form>
  )
}

export function SecurityTab() {
  const dispatch = useAppDispatch()
  const [sessions, setSessions] = useState<DeviceSession[] | null>(null)
  const [history, setHistory] = useState<LoginEvent[] | null>(null)

  const [failed, setFailed] = useState({ sessions: false, history: false })

  const load = useCallback(() => {
    setFailed({ sessions: false, history: false })
    authApi.sessions().then(setSessions).catch(() => setFailed((f) => ({ ...f, sessions: true })))
    authApi.loginHistory().then(setHistory).catch(() => setFailed((f) => ({ ...f, history: true })))
  }, [])
  useEffect(load, [load])

  const act = async (fn: () => Promise<unknown>, done: string) => {
    try {
      await fn()
      dispatch(showToast(done))
      load()
    } catch (e) {
      dispatch(showToast(errorMessage(e), 'error'))
    }
  }

  return (
    <>
      <SettingRow label="Password">
        <ChangePassword />
      </SettingRow>
      <SettingRow label="Your devices">
        {!sessions && failed.sessions ? (
          <LoadError what="your devices" onRetry={load} />
        ) : !sessions ? (
          <div className="space-y-3" aria-busy>
            {[0, 1].map((i) => <div key={i} className="h-12 max-w-xl animate-pulse rounded-lg bg-surface-3" />)}
          </div>
        ) : (
          <ul className="max-w-xl divide-y divide-divider">
            {sessions.map((s) => {
              const { label, mobile } = describeAgent(s.user_agent)
              const Icon = mobile ? Smartphone : Laptop
              return (
                <li key={s.id} className="flex items-center gap-4 py-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-2"><Icon className="size-5 text-fg-muted" aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{label}</p>
                    <p className="text-xs text-fg-muted">
                      {s.current ? <span className="font-medium text-success">This device</span> : `Last active ${when(s.last_seen_at)}`} · {s.ip ?? 'unknown IP'}
                    </p>
                  </div>
                  {!s.current && (
                    <Button variant="text" onClick={() => act(() => authApi.revokeSession(s.id), 'Device signed out.')}>
                      Sign out
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
        {sessions && sessions.length > 1 && (
          <Button variant="outlined" className="mt-3" onClick={() => act(authApi.revokeOtherSessions, 'Signed out of all other devices.')}>
            Sign out of all other devices
          </Button>
        )}
      </SettingRow>
      <SettingRow label="Recent sign-in activity">
        {!history && failed.history && <LoadError what="your sign-in activity" onRetry={load} />}
        {history?.length === 0 && <p className="text-fg-muted">No activity yet.</p>}
        <ul className="max-w-xl space-y-2">
          {history?.slice(0, 10).map((h, i) => (
            <li key={i} className="flex items-center gap-3">
              {h.action === 'login.succeeded' ? <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="Succeeded" /> : <XCircle className="size-4 shrink-0 text-error" aria-label="Failed" />}
              <div className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
                <span className="min-w-0 flex-1">
                  {h.action === 'login.succeeded' ? 'Signed in' : 'Failed sign-in attempt'} · {describeAgent(h.user_agent).label}
                </span>
                <span className="shrink-0 text-xs text-fg-muted">{when(h.created_at)}</span>
              </div>
            </li>
          ))}
        </ul>
      </SettingRow>
    </>
  )
}
