import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router-dom'
import type { z } from 'zod'
import { AuthActions, AuthCard } from '@/components/auth/AuthCard'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { authApi } from '@/features/auth/authApi'
import { identifierSchema } from '@/features/auth/schemas'
import { errorMessage } from '@/lib/api'

export default function ForgotPasswordPage() {
  useDocumentTitle('Account recovery')
  const location = useLocation()
  const [sent, setSent] = useState(false)
  const { register, handleSubmit, setError, formState } = useForm<z.infer<typeof identifierSchema>>({
    resolver: zodResolver(identifierSchema),
    defaultValues: { identifier: (location.state as { identifier?: string } | null)?.identifier ?? '' },
  })

  const submit = handleSubmit(async ({ identifier }) => {
    try {
      await authApi.forgotPassword(identifier)
      setSent(true)
    } catch (e) {
      setError('identifier', { message: errorMessage(e) })
    }
  })

  return (
    <AuthCard
      title="Account recovery"
      subtitle={sent ? 'Check your recovery email' : 'Enter your Techomato Email address or username to get a reset link'}
      loading={formState.isSubmitting}
    >
      {sent ? (
        <>
          <div className="flex gap-4 rounded-2xl bg-surface-3 p-5">
            <MailCheck className="size-6 shrink-0 text-primary" aria-hidden />
            <p className="text-sm text-fg-muted">
              If that account exists and has a verified recovery email, a reset link is on its way. It expires in 30 minutes.
            </p>
          </div>
          <AuthActions>
            <Link to="/login" className="inline-flex h-9 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary hover:bg-primary-hover">
              Back to sign in
            </Link>
          </AuthActions>
        </>
      ) : (
        <form noValidate onSubmit={submit}>
          <TextField label="Email or username" autoComplete="username" autoFocus error={formState.errors.identifier?.message} {...register('identifier')} />
          <AuthActions>
            <Link to="/login" className="mr-auto inline-flex items-center rounded-lg text-sm font-semibold text-primary hover:bg-primary/10">
              Back to sign in
            </Link>
            <Button type="submit" disabled={formState.isSubmitting}>
              Next
            </Button>
          </AuthActions>
        </form>
      )}
    </AuthCard>
  )
}
