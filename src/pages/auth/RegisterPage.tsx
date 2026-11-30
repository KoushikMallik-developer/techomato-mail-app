import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Loader2, MailCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm, type FieldPath } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router-dom'
import { AuthActions, AuthCard } from '@/components/auth/AuthCard'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { authApi } from '@/features/auth/authApi'
import { USERNAME_RE, registerSchema, type RegisterForm } from '@/features/auth/schemas'
import { errorCode, errorMessage } from '@/lib/api'

const DOMAIN = import.meta.env.VITE_MAIL_DOMAIN || 'techomato.com'

const STEPS: { title: string; subtitle: string; fields: FieldPath<RegisterForm>[] }[] = [
  { title: 'Create a TMail Account', subtitle: 'Enter your name', fields: ['full_name'] },
  { title: 'Basic information', subtitle: 'Add a recovery email to verify your account and keep it secure', fields: ['recovery_email', 'phone'] },
  { title: 'Choose your TMail address', subtitle: 'Pick a TMail address for signing in', fields: ['username'] },
  { title: 'Create a strong password', subtitle: 'Create a strong password with a mix of letters, numbers and symbols', fields: ['password', 'confirm_password'] },
  { title: 'Review your account info', subtitle: "You'll use this address to sign in", fields: ['accept_terms'] },
]

const REASONS: Record<string, string> = {
  taken: 'That username is taken. Try another.',
  reserved: 'That username is reserved. Try another.',
  invalid: 'Only letters (a-z), numbers (0-9) and periods (.) are allowed.',
}

/** Debounced live availability check, like Gmail's address picker. */
function useAvailability(username: string) {
  const [state, setState] = useState<{ checking: boolean; available?: boolean; reason?: string | null }>({ checking: false })
  useEffect(() => {
    const name = username.trim().toLowerCase()
    if (!USERNAME_RE.test(name)) return setState({ checking: false })
    setState({ checking: true })
    const t = setTimeout(() => {
      authApi
        .availability(name)
        .then((r) => setState({ checking: false, available: r.available, reason: r.reason }))
        .catch(() => setState({ checking: false }))
    }, 400)
    return () => clearTimeout(t)
  }, [username])
  return state
}

type Gate = 'loading' | 'ok' | 'closed' | 'invite_required' | 'invite_invalid'

const BLOCKED: Record<Exclude<Gate, 'loading' | 'ok'>, [string, string]> = {
  closed: ['Sign-up is closed', "TMail isn't accepting new accounts right now."],
  invite_required: ['TMail is invite-only', 'You need an invite link from a TMail admin to create an account.'],
  invite_invalid: ["This invite can't be used", 'The link is invalid, already used or expired. Ask the person who sent it for a new one.'],
}

export default function RegisterPage() {
  const [params] = useSearchParams()
  const invite = params.get('invite')
  const [gate, setGate] = useState<Gate>('loading')
  useEffect(() => {
    authApi
      .registration(invite)
      .then(({ mode, invite_valid }) => {
        if (mode === 'closed') setGate('closed')
        else if (mode === 'invite' && !invite_valid) setGate(invite ? 'invite_invalid' : 'invite_required')
        else setGate('ok')
      })
      .catch(() => setGate('ok')) // the API enforces the mode on submit anyway
  }, [invite])

  if (gate === 'loading') return <AuthCard title="Create a TMail Account" loading>{null}</AuthCard>
  if (gate !== 'ok') {
    const [title, subtitle] = BLOCKED[gate]
    return (
      <AuthCard title={title} subtitle={subtitle}>
        <AuthActions>
          <Link to="/login" className="inline-flex h-10 items-center rounded-full bg-primary px-6 text-sm font-medium text-on-primary hover:bg-primary-hover">
            Go to sign in
          </Link>
        </AuthActions>
      </AuthCard>
    )
  }
  return <SignUpForm invite={invite} onBlocked={setGate} />
}

function SignUpForm({ invite, onBlocked }: { invite: string | null; onBlocked: (g: Gate) => void }) {
  const [step, setStep] = useState(0)
  const [showPassword, setShowPassword] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    mode: 'onSubmit',
    defaultValues: { full_name: '', recovery_email: '', phone: '', username: '', password: '', confirm_password: '' },
  })
  const { register, getValues, clearErrors, handleSubmit, watch, setError, formState } = form
  const { errors, isSubmitting } = formState
  const username = watch('username')
  const availability = useAvailability(username)
  // Editing a field clears its error (errors are set manually per step, so RHF won't re-validate them).
  useEffect(() => {
    const sub = watch((_, { name }) => name && clearErrors(name))
    return () => sub.unsubscribe()
  }, [watch, clearErrors])

  const next = () => {
    // Validate the whole form with terms assumed accepted, so cross-field rules (password match)
    // run now; only this step's errors are shown.
    const fields = STEPS[step].fields as string[]
    clearErrors(STEPS[step].fields)
    const result = registerSchema.safeParse({ ...getValues(), accept_terms: true })
    const issues = result.success ? [] : result.error.issues.filter((i) => fields.includes(String(i.path[0])))
    if (issues.length) {
      issues.forEach((i) => setError(i.path[0] as FieldPath<RegisterForm>, { message: i.message }))
      return
    }
    if (step === 2) {
      if (availability.checking) return
      if (availability.available === false) {
        setError('username', { message: REASONS[availability.reason ?? ''] ?? 'That username is not available.' })
        return
      }
    }
    setStep((s) => s + 1)
  }

  const toStepWithError = (errs: typeof errors) => {
    const i = STEPS.findIndex((s) => s.fields.some((f) => f in errs))
    if (i >= 0 && i !== step) setStep(i)
  }

  const submit = handleSubmit(async (v) => {
    setServerError(null)
    try {
      await authApi.register({ ...v, phone: v.phone || undefined, invite_token: invite })
      setDone(v.recovery_email)
    } catch (e) {
      const code = errorCode(e) ?? ''
      if (code === 'invite_invalid' || code === 'registration_closed') {
        onBlocked(code === 'invite_invalid' ? 'invite_invalid' : 'closed')
      } else if (code.startsWith('username_')) {
        setStep(2)
        setError('username', { message: REASONS[code.replace('username_', '')] ?? errorMessage(e) })
      } else if (code === 'recovery_email_limit') {
        setStep(1)
        setError('recovery_email', { message: errorMessage(e) })
      } else {
        setServerError(errorMessage(e))
      }
    }
  }, toStepWithError)

  if (done) {
    return (
      <AuthCard title="Verify your email" subtitle={<>We sent a verification link to <b className="font-medium">{done}</b>.</>}>
        <div className="flex gap-4 rounded-2xl bg-surface-3 p-5">
          <MailCheck className="size-6 shrink-0 text-primary" aria-hidden />
          <p className="text-sm text-fg-muted">
            Open the link to activate <b className="font-medium text-fg">{username.toLowerCase()}@{DOMAIN}</b>. It expires in 24 hours. Didn't
            get it? Check spam, or sign in to request a new one.
          </p>
        </div>
        <AuthActions>
          <Link to="/login" className="inline-flex h-10 items-center rounded-full bg-primary px-6 text-sm font-medium text-on-primary hover:bg-primary-hover">
            Go to sign in
          </Link>
        </AuthActions>
      </AuthCard>
    )
  }

  const { title, subtitle } = STEPS[step]
  const values = watch()
  const isLast = step === STEPS.length - 1

  return (
    <AuthCard title={title} subtitle={subtitle} loading={isSubmitting}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (isLast) void submit()
          else next()
        }}
      >
        <div className="flex flex-col gap-4">
          {step === 0 && <TextField label="Full name" autoComplete="name" autoFocus error={errors.full_name?.message} {...register('full_name')} />}

          {step === 1 && (
            <>
              <TextField
                label="Recovery email"
                type="email"
                autoComplete="email"
                autoFocus
                error={errors.recovery_email?.message}
                hint="We'll send a verification link here. It's also how you reset your password."
                {...register('recovery_email')}
              />
              <TextField label="Phone number (optional)" type="tel" autoComplete="tel" error={errors.phone?.message} {...register('phone')} />
            </>
          )}

          {step === 2 && (
            <TextField
              label="Username"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              suffix={`@${DOMAIN}`}
              error={errors.username?.message ?? (availability.available === false ? REASONS[availability.reason ?? ''] : undefined)}
              hint={
                availability.checking ? (
                  <span className="inline-flex items-center gap-1">
                    <Loader2 className="size-3 animate-spin" aria-hidden /> Checking availability…
                  </span>
                ) : availability.available ? (
                  <span className="inline-flex items-center gap-1 text-success">
                    <CheckCircle2 className="size-3" aria-hidden /> Available
                  </span>
                ) : (
                  'You can use letters, numbers & periods'
                )
              }
              {...register('username')}
            />
          )}

          {step === 3 && (
            <>
              <TextField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                autoFocus
                error={errors.password?.message}
                {...register('password')}
              />
              <TextField
                label="Confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                error={errors.confirm_password?.message}
                {...register('confirm_password')}
              />
              <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
                <input type="checkbox" className="size-[18px] accent-primary" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
                Show password
              </label>
            </>
          )}

          {step === 4 && (
            <>
              <dl className="divide-y divide-divider rounded-2xl border border-divider text-sm">
                {[
                  ['Name', values.full_name],
                  ['TMail address', `${values.username.toLowerCase()}@${DOMAIN}`],
                  ['Recovery email', values.recovery_email],
                  ...(values.phone ? [['Phone', values.phone]] : []),
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 px-4 py-3">
                    <dt className="text-fg-muted">{k}</dt>
                    <dd className="truncate font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-primary" {...register('accept_terms')} />
                <span>
                  I agree to the TMail{' '}
                  <Link to="/terms" target="_blank" className="font-medium text-primary hover:underline">Terms of Service</Link> and{' '}
                  <Link to="/privacy" target="_blank" className="font-medium text-primary hover:underline">Privacy Policy</Link>.
                </span>
              </label>
              {errors.accept_terms && <p className="text-xs text-error">{errors.accept_terms.message}</p>}
              {serverError && <p role="alert" className="text-sm text-error">{serverError}</p>}
            </>
          )}
        </div>

        <AuthActions>
          {step === 0 ? (
            <Link to="/login" className="mr-auto inline-flex h-10 items-center rounded-full px-3 text-sm font-medium text-primary hover:bg-primary/10">
              Sign in instead
            </Link>
          ) : (
            <Button variant="text" className="mr-auto px-3" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isLast ? 'Create account' : 'Next'}
          </Button>
        </AuthActions>
        <p className="mt-6 text-right text-xs text-fg-subtle" aria-live="polite">
          Step {step + 1} of {STEPS.length}
        </p>
      </form>
    </AuthCard>
  )
}
