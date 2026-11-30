import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { z } from 'zod'
import { useAppDispatch } from '@/app/store'
import { AuthActions, AuthCard } from '@/components/auth/AuthCard'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { authApi } from '@/features/auth/authApi'
import { signedIn } from '@/features/auth/authSlice'
import { identifierSchema, loginPasswordSchema } from '@/features/auth/schemas'
import { showToast } from '@/features/ui/toastSlice'
import { errorCode, errorMessage } from '@/lib/api'

const DOMAIN = import.meta.env.VITE_MAIL_DOMAIN || 'techomato.com'

function IdentifierStep({ onNext }: { onNext: (id: string) => void }) {
  const { register, handleSubmit, formState } = useForm<z.infer<typeof identifierSchema>>({
    resolver: zodResolver(identifierSchema),
  })
  return (
    <form noValidate onSubmit={handleSubmit((v) => onNext(v.identifier.toLowerCase()))}>
      <TextField
        label="Email or username"
        autoComplete="username"
        autoFocus
        error={formState.errors.identifier?.message}
        {...register('identifier')}
      />
      <Link to="/forgot-password" className="mt-2 inline-block text-sm font-medium text-primary hover:underline">
        Forgot password?
      </Link>
      <p className="mt-10 text-sm text-fg-muted">Not your computer? Use a private browsing window to sign in.</p>
      <AuthActions>
        <Link to="/signup" className="inline-flex h-10 items-center rounded-full px-6 text-sm font-medium text-primary hover:bg-primary/10">
          Create account
        </Link>
        <Button type="submit">Next</Button>
      </AuthActions>
    </form>
  )
}

function PasswordStep({ identifier }: { identifier: string }) {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [show, setShow] = useState(false)
  const [unverified, setUnverified] = useState(false)
  const { register, handleSubmit, setError, formState } = useForm<z.infer<typeof loginPasswordSchema>>({
    resolver: zodResolver(loginPasswordSchema),
  })

  const submit = handleSubmit(async ({ password }) => {
    try {
      const session = await authApi.login(identifier, password)
      dispatch(signedIn(session))
      const from = (location.state as { from?: string } | null)?.from
      navigate(from && from.startsWith('/') ? from : '/mail/inbox', { replace: true })
    } catch (e) {
      const code = errorCode(e)
      if (code === 'email_not_verified') setUnverified(true)
      const message =
        code === 'invalid_credentials' ? 'Wrong password. Try again or click Forgot password to reset it.' : errorMessage(e)
      setError('password', { message })
    }
  })

  const resend = async () => {
    await authApi.resendVerification(identifier).catch(() => undefined)
    dispatch(showToast('If your account needs verification, we sent a new link to your recovery email.'))
  }

  return (
    <form noValidate onSubmit={submit}>
      <TextField
        label="Enter your password"
        type={show ? 'text' : 'password'}
        autoComplete="current-password"
        autoFocus
        error={formState.errors.password?.message}
        {...register('password')}
      />
      <label className="mt-3 flex w-fit cursor-pointer items-center gap-3 py-2 text-sm text-fg">
        <input type="checkbox" className="size-[18px] accent-primary" checked={show} onChange={(e) => setShow(e.target.checked)} />
        Show password
      </label>
      {unverified && (
        <button type="button" onClick={resend} className="mt-2 text-sm font-medium text-primary hover:underline">
          Resend verification email
        </button>
      )}
      <AuthActions>
        <Link to="/forgot-password" state={{ identifier }} className="mr-auto inline-flex h-10 items-center rounded-full px-3 text-sm font-medium text-primary hover:bg-primary/10">
          Forgot password?
        </Link>
        <Button type="submit" disabled={formState.isSubmitting}>
          Next
        </Button>
      </AuthActions>
    </form>
  )
}

export default function LoginPage() {
  const [identifier, setIdentifier] = useState<string | null>(null)
  const display = identifier && !identifier.includes('@') ? `${identifier}@${DOMAIN}` : identifier

  return (
    <AuthCard
      title={identifier ? 'Welcome' : 'Sign in'}
      subtitle={
        identifier ? (
          <button
            type="button"
            onClick={() => setIdentifier(null)}
            aria-label={`${display} â€” use a different account`}
            className="inline-flex h-8 max-w-full items-center gap-2 rounded-full border border-outline py-0.5 pl-0.5 pr-2 text-sm font-medium hover:bg-hover"
          >
            <Avatar name={identifier} className="size-6 text-xs" />
            <span className="truncate">{display}</span>
            <ChevronDown className="size-4 shrink-0" />
          </button>
        ) : (
          'to continue to TMail'
        )
      }
    >
      {identifier ? (
        <PasswordStep identifier={identifier} />
      ) : (
        <IdentifierStep onNext={setIdentifier} />
      )}
    </AuthCard>
  )
}
