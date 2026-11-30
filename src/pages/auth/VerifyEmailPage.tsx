import { CheckCircle2, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AuthActions, AuthCard } from '@/components/auth/AuthCard'
import { authApi } from '@/features/auth/authApi'
import { errorMessage } from '@/lib/api'

export default function VerifyEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token')
  const [state, setState] = useState<{ status: 'loading' | 'ok' | 'error'; message?: string }>(
    token ? { status: 'loading' } : { status: 'error', message: 'This verification link is incomplete.' },
  )
  const started = useRef(false)

  useEffect(() => {
    // Tokens are single-use: guard against StrictMode's double effect run.
    if (!token || started.current) return
    started.current = true
    authApi
      .verifyEmail(token)
      .then(() => setState({ status: 'ok' }))
      .catch((e) => setState({ status: 'error', message: errorMessage(e) }))
  }, [token])

  const ok = state.status === 'ok'
  return (
    <AuthCard
      title={state.status === 'loading' ? 'Verifying…' : ok ? "You're all set" : "Couldn't verify"}
      subtitle={state.status === 'loading' ? 'One moment' : ok ? 'Your recovery email is verified and your account is active.' : state.message}
      loading={state.status === 'loading'}
    >
      {state.status !== 'loading' && (
        <>
          <div className="flex items-center gap-4 rounded-2xl bg-surface-3 p-5 text-sm text-fg-muted">
            {ok ? <CheckCircle2 className="size-6 shrink-0 text-success" aria-hidden /> : <XCircle className="size-6 shrink-0 text-error" aria-hidden />}
            {ok
              ? 'You can sign in now. Your inbox shows when your mailbox is ready to use.'
              : 'Links expire after 24 hours and work once. Sign in to request a new one.'}
          </div>
          <AuthActions>
            <Link to="/login" className="inline-flex h-10 items-center rounded-full bg-primary px-6 text-sm font-medium text-on-primary hover:bg-primary-hover">
              Sign in
            </Link>
          </AuthActions>
        </>
      )}
    </AuthCard>
  )
}
