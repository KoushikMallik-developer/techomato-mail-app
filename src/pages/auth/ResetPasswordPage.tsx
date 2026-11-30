import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router-dom'
import type { z } from 'zod'
import { AuthActions, AuthCard } from '@/components/auth/AuthCard'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { authApi } from '@/features/auth/authApi'
import { newPasswordSchema } from '@/features/auth/schemas'
import { errorCode, errorMessage } from '@/lib/api'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [state, setState] = useState<'form' | 'done' | 'invalid'>(token ? 'form' : 'invalid')
  const [show, setShow] = useState(false)
  const { register, handleSubmit, setError, formState } = useForm<z.infer<typeof newPasswordSchema>>({
    resolver: zodResolver(newPasswordSchema),
  })

  const submit = handleSubmit(async ({ password }) => {
    try {
      await authApi.resetPassword(token, password)
      setState('done')
    } catch (e) {
      if (errorCode(e) === 'invalid_token') setState('invalid')
      else setError('password', { message: errorMessage(e) })
    }
  })

  if (state !== 'form') {
    const ok = state === 'done'
    return (
      <AuthCard
        title={ok ? 'Password changed' : 'Link expired'}
        subtitle={ok ? 'You were signed out everywhere. Sign in with your new password.' : 'This reset link is invalid or was already used. Request a new one.'}
      >
        <AuthActions>
          <Link
            to={ok ? '/login' : '/forgot-password'}
            className="inline-flex h-10 items-center rounded-full bg-primary px-6 text-sm font-medium text-on-primary hover:bg-primary-hover"
          >
            {ok ? 'Sign in' : 'Get a new link'}
          </Link>
        </AuthActions>
      </AuthCard>
    )
  }

  return (
    <AuthCard title="Change password" subtitle="Create a strong password you don't use on other sites" loading={formState.isSubmitting}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <TextField label="New password" type={show ? 'text' : 'password'} autoComplete="new-password" autoFocus error={formState.errors.password?.message} {...register('password')} />
        <TextField label="Confirm new password" type={show ? 'text' : 'password'} autoComplete="new-password" error={formState.errors.confirm_password?.message} {...register('confirm_password')} />
        <label className="flex w-fit cursor-pointer items-center gap-3 text-sm">
          <input type="checkbox" className="size-[18px] accent-primary" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Show password
        </label>
        <AuthActions>
          <Button type="submit" disabled={formState.isSubmitting}>
            Save password
          </Button>
        </AuthActions>
      </form>
    </AuthCard>
  )
}
