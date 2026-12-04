import { useDocumentTitle } from '@/hooks/useDocumentTitle'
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

/** Password reset, or (setup) the first password from an admin-created account's setup link. */
export default function ResetPasswordPage({ setup = false }: { setup?: boolean }) {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [state, setState] = useState<'form' | 'done' | 'invalid'>(token ? 'form' : 'invalid')
  const [show, setShow] = useState(false)
  const { register, handleSubmit, setError, formState } = useForm<z.infer<typeof newPasswordSchema>>({
    resolver: zodResolver(newPasswordSchema),
  })
  useDocumentTitle(state === 'invalid' ? 'Link expired' : setup ? 'Set up your account' : 'Change password')

  const submit = handleSubmit(async ({ password }) => {
    try {
      await (setup ? authApi.activate : authApi.resetPassword)(token, password)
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
        title={ok ? (setup ? 'Your account is ready' : 'Password changed') : 'Link expired'}
        subtitle={
          ok
            ? setup
              ? 'Your password is set and your mailbox is being prepared. Sign in to start using Techomato Email.'
              : 'You were signed out everywhere. Sign in with your new password.'
            : setup
              ? 'This setup link is invalid, expired or already used. Ask your Techomato admin to send a new one.'
              : 'This reset link is invalid or was already used. Request a new one.'
        }
      >
        <AuthActions>
          <Link
            to={ok || setup ? '/login' : '/forgot-password'}
            className="inline-flex h-9 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            {ok || setup ? 'Sign in' : 'Get a new link'}
          </Link>
        </AuthActions>
      </AuthCard>
    )
  }

  return (
    <AuthCard
      title={setup ? 'Set up your account' : 'Change password'}
      subtitle={
        setup
          ? 'Your Techomato Email account is ready. Create a strong password to verify it and start using Techomato Email.'
          : "Create a strong password you don't use on other sites"
      }
      loading={formState.isSubmitting}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <TextField label="New password" type={show ? 'text' : 'password'} autoComplete="new-password" autoFocus error={formState.errors.password?.message} {...register('password')} />
        <TextField label="Confirm new password" type={show ? 'text' : 'password'} autoComplete="new-password" error={formState.errors.confirm_password?.message} {...register('confirm_password')} />
        <label className="flex w-fit cursor-pointer select-none items-center gap-3 text-sm">
          <input type="checkbox" className="size-4 accent-primary" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Show password
        </label>
        <AuthActions>
          <Button type="submit" disabled={formState.isSubmitting}>
            {setup ? 'Activate account' : 'Save password'}
          </Button>
        </AuthActions>
      </form>
    </AuthCard>
  )
}
