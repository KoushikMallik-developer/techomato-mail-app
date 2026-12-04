import { X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '@/app/store'
import { IconButton } from '@/components/ui/Button'
import { authApi, type UserUpdate } from '@/features/auth/authApi'
import { userUpdated } from '@/features/auth/authSlice'
import { playChime, setSoundEnabled, soundEnabled } from '@/features/mail/newMailSound'
import type { Density, Theme } from '@/features/auth/types'
import { showToast } from '@/features/ui/toastSlice'
import { errorMessage } from '@/lib/api'

const DENSITIES: { value: Density; label: string }[] = [
  { value: 'default', label: 'Default' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'compact', label: 'Compact' },
]
const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Device default' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

/** Quick settings panel: saves immediately. */
export function QuickSettings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useAppSelector((s) => s.auth.user!.profile)
  const dispatch = useAppDispatch()
  const [sound, setSound] = useState(soundEnabled)

  const save = async (patch: UserUpdate) => {
    try {
      dispatch(userUpdated(await authApi.updateMe(patch)))
    } catch (e) {
      dispatch(showToast(errorMessage(e), 'error'))
    }
  }

  if (!open) return null
  return (
    <aside aria-label="Quick settings" className="relative flex w-[300px] shrink-0 flex-col overflow-y-auto rounded-xl border border-divider bg-surface p-4 max-lg:fixed max-lg:inset-y-2 max-lg:right-2 max-lg:z-40 max-lg:shadow-menu lg:my-2 lg:mr-2">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Quick settings</h2>
        <IconButton label="Close" onClick={onClose}>
          <X className="size-5" />
        </IconButton>
      </div>
      <Link to="/settings/general" onClick={onClose} className="mt-2 inline-flex h-9 items-center justify-center rounded-lg border border-divider text-sm font-semibold text-fg hover:border-outline hover:bg-hover">
        See all settings
      </Link>
      {[
        { title: 'Theme', name: 'theme', options: THEMES, value: profile.theme },
        { title: 'Density', name: 'density', options: DENSITIES, value: profile.density },
      ].map((group) => (
        <fieldset key={group.name} className="mt-6 border-t border-divider pt-4">
          <legend className="sr-only">{group.title}</legend>
          <p className="mb-1 text-xs font-semibold text-fg-muted">{group.title}</p>
          {group.options.map((o) => (
            <label key={o.value} className="-mx-2 flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-hover">
              <input
                type="radio"
                name={group.name}
                value={o.value}
                checked={group.value === o.value}
                onChange={() => save({ [group.name]: o.value })}
                className="size-4 accent-primary"
              />
              {o.label}
            </label>
          ))}
        </fieldset>
      ))}
      <label className="-mx-2 mt-6 flex cursor-pointer items-center gap-3 rounded-lg border-t border-divider px-2 pb-2 pt-4 text-sm">
        <input
          type="checkbox"
          checked={sound}
          onChange={(e) => {
            const on = e.target.checked
            setSound(on)
            setSoundEnabled(on)
            if (on) playChime() // let them hear it
          }}
          className="size-4 accent-primary"
        />
        Sound for new mail
      </label>
    </aside>
  )
}
