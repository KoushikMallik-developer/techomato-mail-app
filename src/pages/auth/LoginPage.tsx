import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown, ShieldCheck } from 'lucide-react'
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
      <Link to="/forgot-password" className="mt-3 inline-block text-sm font-semibold pointer-coarse:py-3 text-primary hover:underline">
        Forgot password?
      </Link>
      <p className="mt-8 flex items-start gap-2.5 text-sm text-fg-muted">
        <ShieldCheck className="mt-px size-4 shrink-0" aria-hidden />
        Not your computer? Use a private window to sign in.
      </p>
      <AuthActions>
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
      const message =
        errorCode(e) === 'invalid_credentials' ? 'Wrong password. Try again or click Forgot password to reset it.' : errorMessage(e)
      setError('password', { message })
    }
  })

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
      <label className="mt-3 flex w-fit cursor-pointer select-none items-center gap-3 py-2 text-sm text-fg">
        <input type="checkbox" className="size-4 accent-primary" checked={show} onChange={(e) => setShow(e.target.checked)} />
        Show password
      </label>
      <AuthActions>
        <Link to="/forgot-password" state={{ identifier }} className="mr-auto inline-flex items-center rounded-lg text-sm font-semibold text-primary hover:bg-primary/10">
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
  useDocumentTitle('Sign in')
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
            aria-label={`${display} — use a different account`}
            className="inline-flex h-10 max-w-full items-center gap-2.5 rounded-full border border-divider py-1 pl-1 pr-3 text-sm font-semibold text-fg hover:bg-hover"
          >
            <Avatar name={identifier} className="size-8 text-sm" />
            <span className="truncate">{display}</span>
            <ChevronDown className="size-4 shrink-0" />
          </button>
        ) : (
          'to continue to Techomato Email'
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
