import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { TextField } from '@/components/ui/TextField'
import { authApi } from '@/features/auth/authApi'
import { sessionExpired, userUpdated } from '@/features/auth/authSlice'
import { showToast } from '@/features/ui/toastSlice'
import { errorMessage } from '@/lib/api'
import { SettingRow } from './SettingsPage'

const schema = z.object({
  full_name: z.string().trim().min(1, 'Enter your name').max(120),
  display_name: z.string().trim().max(120),
  phone: z.string().trim().regex(/^(\+?[0-9 ()-]{7,20})?$/, 'Enter a valid phone number'),
})

function DeleteAccount() {
  const dispatch = useAppDispatch()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)

  const confirm = async () => {
    setBusy(true)
    try {
      await authApi.deleteMe(password)
      dispatch(sessionExpired())
    } catch (e) {
      setError(errorMessage(e))
      setBusy(false)
    }
  }

  return (
    <>
      <Button variant="outlined" className="!text-error" onClick={() => setOpen(true)}>
        Delete account
      </Button>
      <Dialog
        open={open}
        title="Delete your account?"
        onClose={() => setOpen(false)}
        actions={
          <>
            <Button variant="text" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirm} disabled={!password || busy}>
              Delete
            </Button>
          </>
        }
      >
        <p className="mb-4">You'll be signed out everywhere and lose access to this address. The address can't be registered again.</p>
        <TextField label="Enter your password" type="password" autoComplete="current-password" value={password} error={error} onChange={(e) => setPassword(e.target.value)} />
      </Dialog>
    </>
  )
}

export function AccountTab() {
  const user = useAppSelector((s) => s.auth.user)!
  const dispatch = useAppDispatch()
  const { register, handleSubmit, formState, reset } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { full_name: user.full_name, display_name: user.profile.display_name ?? '', phone: user.phone ?? '' },
  })

  const save = handleSubmit(async (v) => {
    try {
      const updated = await authApi.updateMe({ full_name: v.full_name, display_name: v.display_name || null, phone: v.phone || null })
      dispatch(userUpdated(updated))
      reset(v)
      dispatch(showToast('Profile updated.'))
    } catch (e) {
      dispatch(showToast(errorMessage(e), 'error'))
    }
  })

  return (
    <>
      <SettingRow label="Your Techomato Email account">
        <div className="flex items-center gap-4">
          <Avatar name={user.profile.display_name || user.full_name} className="size-16 text-3xl" />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{user.email}</p>
            <p className="text-fg-muted">Member since {new Date(user.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
          </div>
        </div>
      </SettingRow>
      <form noValidate onSubmit={save}>
        <SettingRow label="Profile">
          <div className="flex max-w-md flex-col gap-4">
            <TextField label="Full name" autoComplete="name" error={formState.errors.full_name?.message} {...register('full_name')} />
            <TextField label="Display name" hint="Shown to people you email" error={formState.errors.display_name?.message} {...register('display_name')} />
            <TextField label="Phone (optional)" type="tel" autoComplete="tel" error={formState.errors.phone?.message} {...register('phone')} />
            <div>
              <Button type="submit" disabled={!formState.isDirty || formState.isSubmitting}>
                Save
              </Button>
            </div>
          </div>
        </SettingRow>
      </form>
      <SettingRow label="Recovery email">
        {user.recovery_email ? (
          <>
            <p>{user.recovery_email}</p>
            <p className="mt-1 text-fg-muted">Password reset links are sent here.</p>
          </>
        ) : (
          <p className="text-fg-muted">Not set. To reset a forgotten password, ask your mail administrator.</p>
        )}
      </SettingRow>
      <SettingRow label="Delete account">
        <DeleteAccount />
      </SettingRow>
    </>
  )
}
